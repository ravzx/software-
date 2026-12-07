import type { LeadPrevia } from "@/lib/leads/places.ts";

export type SituacaoPrevia = "novo" | "ja_na_base" | "repetido" | "bloqueado";
export type LinhaPrevia = LeadPrevia & { situacao: SituacaoPrevia; qualificado: boolean };

export type ResultadoBusca = {
  erro?: string;
  aviso?: string;
  linhas?: LinhaPrevia[];
  descartadosFechados?: number;
  paginas?: number;
  uso?: { usadas: number; limite: number };
};

export type ResultadoImportacao = {
  erro?: string;
  inseridos?: number;
  duplicados?: number;
  bloqueados?: number;
};
