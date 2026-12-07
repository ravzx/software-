"use server";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { fieldMask, PLACES_URL, textoBusca, tratarPlace, type PlaceApi } from "@/lib/leads/places.ts";
import { respostaFalsa } from "@/lib/leads/places-mock.ts";
import type { LinhaPrevia, ResultadoBusca, ResultadoImportacao } from "./tipos";

type Entrada = {
  palavra: string;
  cidade: string;
  uf: string;
  regiao: string;
  paginas: number;
  comAvaliacoes: boolean;
};

async function chamarGoogle(body: Record<string, unknown>, comAvaliacoes: boolean) {
  if (process.env.PLACES_MOCK === "1") {
    const pagina = body.pageToken ? Number(String(body.pageToken).split("-")[1]) : 0;
    return respostaFalsa(String(body.textQuery), pagina);
  }
  const chave = process.env.GOOGLE_PLACES_API_KEY;
  if (!chave) throw new Error("GOOGLE_PLACES_API_KEY não configurada no servidor.");
  const res = await fetch(PLACES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": chave,
      "X-Goog-FieldMask": fieldMask(comAvaliacoes),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (json as { error?: { message?: string } }).error?.message ?? `HTTP ${res.status}`;
    throw new Error(`Google Places recusou a busca: ${msg}`);
  }
  return json as { places?: PlaceApi[]; nextPageToken?: string };
}

export async function buscarLeads(e: Entrada): Promise<ResultadoBusca> {
  await requireAdmin();
  const palavra = e.palavra?.trim();
  const cidade = e.cidade?.trim();
  const uf = e.uf?.trim().toUpperCase();
  const paginas = Math.min(3, Math.max(1, Math.floor(Number(e.paginas) || 1)));
  if (!palavra || !cidade || !/^[A-Z]{2}$/.test(uf ?? "")) {
    return { erro: "Preencha palavra-chave, cidade e UF (2 letras)." };
  }

  const supabase = await createClient();
  const settings = await getSettings();
  const textQuery = textoBusca(palavra, cidade, uf);
  const brutos: PlaceApi[] = [];
  let pageToken: string | undefined;
  let feitas = 0;
  let uso: { usadas: number; limite: number } | undefined;
  let aviso: string | undefined;

  for (let i = 0; i < paginas; i++) {
    // Conta a consulta ANTES de chamar o Google; bloqueia no limite.
    const { data: reserva, error } = await supabase.rpc("reservar_consulta_google").single<{
      ok: boolean;
      usadas: number;
      limite: number;
    }>();
    if (error || !reserva) return { erro: "Não foi possível registrar a consulta." };
    uso = { usadas: reserva.usadas, limite: reserva.limite };
    if (!reserva.ok) {
      aviso = `Limite de ${reserva.limite} consultas do mês atingido. Busca bloqueada.`;
      break;
    }
    const body: Record<string, unknown> = { textQuery, languageCode: "pt-BR", regionCode: "BR", pageSize: 20 };
    if (pageToken) body.pageToken = pageToken;
    try {
      const r = await chamarGoogle(body, e.comAvaliacoes);
      feitas++;
      brutos.push(...(r.places ?? []));
      pageToken = r.nextPageToken;
    } catch (err) {
      return { erro: (err as Error).message, uso };
    }
    if (!pageToken) break;
  }

  if (feitas === 0) return { erro: aviso ?? "Nenhuma consulta feita.", uso };

  const abertos = brutos.filter((p) => p.businessStatus === "OPERATIONAL");
  const pesos = settings;
  const tratados = abertos.map((p) =>
    tratarPlace(p, { nicho: palavra, regiao: e.regiao?.trim() || null, cidade, uf }, pesos),
  );

  // Deduplicação contra a base e a lista de bloqueio
  const placeIds = tratados.map((t) => t.place_id);
  const fones = tratados.map((t) => t.telefone_e164).filter((t): t is string => !!t);
  const [{ data: porPlace }, { data: porFone }, { data: bloqueados }] = await Promise.all([
    supabase.from("leads").select("place_id").in("place_id", placeIds),
    fones.length ? supabase.from("leads").select("telefone_e164").in("telefone_e164", fones) : Promise.resolve({ data: [] }),
    fones.length ? supabase.from("do_not_call").select("telefone_e164").in("telefone_e164", fones) : Promise.resolve({ data: [] }),
  ]);
  const placesBase = new Set((porPlace ?? []).map((x) => x.place_id));
  const fonesBase = new Set((porFone ?? []).map((x) => x.telefone_e164));
  const fonesBloq = new Set((bloqueados ?? []).map((x) => x.telefone_e164));

  const vistosPlace = new Set<string>();
  const vistosFone = new Set<string>();
  const linhas: LinhaPrevia[] = tratados.map((t) => {
    let situacao: LinhaPrevia["situacao"] = "novo";
    if (t.telefone_e164 && fonesBloq.has(t.telefone_e164)) situacao = "bloqueado";
    else if (placesBase.has(t.place_id) || (t.telefone_e164 && fonesBase.has(t.telefone_e164))) situacao = "ja_na_base";
    else if (vistosPlace.has(t.place_id) || (t.telefone_e164 && vistosFone.has(t.telefone_e164))) situacao = "repetido";
    vistosPlace.add(t.place_id);
    if (t.telefone_e164) vistosFone.add(t.telefone_e164);
    return {
      ...t,
      situacao,
      qualificado: situacao === "novo" && !!t.telefone_e164 && t.pontuacao >= settings.pontuacao_minima_qualificado,
    };
  });
  linhas.sort((a, b) => b.pontuacao - a.pontuacao);

  return { linhas, descartadosFechados: brutos.length - abertos.length, paginas: feitas, uso, aviso };
}

export async function importarLeads(linhas: LinhaPrevia[]): Promise<ResultadoImportacao> {
  await requireAdmin();
  if (!Array.isArray(linhas) || linhas.length === 0) return { erro: "Nenhum lead selecionado." };
  if (linhas.length > 100) return { erro: "Máximo de 100 leads por importação." };
  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const payload = linhas.map(({ situacao, qualificado, ...lead }) => lead);
  const { data, error } = await supabase.rpc("importar_leads", { p_leads: payload });
  if (error) return { erro: `Falha ao importar: ${error.message}` };
  return data as ResultadoImportacao;
}
