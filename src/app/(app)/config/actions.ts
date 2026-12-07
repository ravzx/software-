"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { lerCidades } from "@/lib/cidades.ts";

export type EstadoConfig = { ok?: boolean; erro?: string };

const INTEIROS = [
  "limite_consultas_google", "meta_ligacoes_dia", "pontuacao_minima_qualificado",
  "peso_sem_site", "peso_rede_social", "peso_celular", "peso_muitas_avaliacoes", "min_avaliacoes_muitas",
  "peso_nota_alta", "peso_poucas_avaliacoes", "max_avaliacoes_poucas", "duracao_reuniao_min",
] as const;
const DECIMAIS = ["nota_alta_min", "comissao_reuniao_realizada", "comissao_venda_fechada"] as const;

function numero(v: FormDataEntryValue | null) {
  return Number(String(v ?? "").replace(",", "."));
}

export async function salvarConfig(_: EstadoConfig, fd: FormData): Promise<EstadoConfig> {
  await requireAdmin();
  const dados: Record<string, unknown> = {};
  for (const k of INTEIROS) {
    const n = numero(fd.get(k));
    if (!Number.isInteger(n)) return { erro: `Valor inválido em ${k}.` };
    dados[k] = n;
  }
  for (const k of DECIMAIS) {
    const n = numero(fd.get(k));
    if (!Number.isFinite(n) || n < 0) return { erro: `Valor inválido em ${k}.` };
    dados[k] = n;
  }
  dados.nome_empresa = String(fd.get("nome_empresa") ?? "").trim() || "Nossa Empresa";
  dados.nichos = String(fd.get("nichos") ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  try {
    dados.cidades = lerCidades(String(fd.get("cidades") ?? ""));
  } catch (e) {
    return { erro: (e as Error).message };
  }
  if ((dados.limite_consultas_google as number) < 0) return { erro: "Limite de consultas não pode ser negativo." };

  const supabase = await createClient();
  const { error } = await supabase.from("settings").update(dados).eq("id", 1);
  if (error) return { erro: `Não foi possível salvar: ${error.message}` };
  revalidatePath("/", "layout");
  return { ok: true };
}
