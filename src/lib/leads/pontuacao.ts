import type { SituacaoSite } from "./site.ts";

export type Pesos = {
  peso_sem_site: number;
  peso_rede_social: number;
  peso_celular: number;
  peso_muitas_avaliacoes: number;
  min_avaliacoes_muitas: number;
  peso_nota_alta: number;
  nota_alta_min: number;
  peso_poucas_avaliacoes: number;
  max_avaliacoes_poucas: number;
};

export const PESOS_PADRAO: Pesos = {
  peso_sem_site: 35,
  peso_rede_social: 25,
  peso_celular: 25,
  peso_muitas_avaliacoes: 20,
  min_avaliacoes_muitas: 20,
  peso_nota_alta: 10,
  nota_alta_min: 4.3,
  peso_poucas_avaliacoes: -20,
  max_avaliacoes_poucas: 5,
};

export type DadosPontuacao = {
  site: SituacaoSite;
  celular: boolean;
  avaliacoes: number;
  nota: number | null;
};

/** Pontuação de 0 a 100 com os pesos das configurações. */
export function pontuar(d: DadosPontuacao, p: Pesos = PESOS_PADRAO): number {
  let s = 0;
  if (d.site === "sem_site") s += p.peso_sem_site;
  if (d.site === "rede_social") s += p.peso_rede_social;
  if (d.celular) s += p.peso_celular;
  if (d.avaliacoes >= p.min_avaliacoes_muitas) s += p.peso_muitas_avaliacoes;
  if (d.nota != null && d.nota >= Number(p.nota_alta_min)) s += p.peso_nota_alta;
  if (d.avaliacoes <= p.max_avaliacoes_poucas) s += p.peso_poucas_avaliacoes;
  return Math.max(0, Math.min(100, Math.round(s)));
}
