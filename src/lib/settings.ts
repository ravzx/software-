import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Settings = {
  nome_empresa: string;
  meta_ligacoes_dia: number;
  limite_consultas_google: number;
  peso_sem_site: number;
  peso_rede_social: number;
  peso_celular: number;
  peso_muitas_avaliacoes: number;
  min_avaliacoes_muitas: number;
  peso_nota_alta: number;
  nota_alta_min: number;
  peso_poucas_avaliacoes: number;
  max_avaliacoes_poucas: number;
  pontuacao_minima_qualificado: number;
  comissao_reuniao_realizada: number;
  comissao_venda_fechada: number;
  duracao_reuniao_min: number;
  nichos: string[];
  cidades: { cidade: string; uf: string; regiao?: string }[];
};

export async function getSettings(): Promise<Settings> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();
  if (error || !data) throw new Error("Não foi possível carregar as configurações.");
  return {
    ...data,
    nota_alta_min: Number(data.nota_alta_min),
    comissao_reuniao_realizada: Number(data.comissao_reuniao_realizada),
    comissao_venda_fechada: Number(data.comissao_venda_fechada),
  } as Settings;
}
