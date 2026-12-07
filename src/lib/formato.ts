export const FUSO_PADRAO = "America/Bahia";

export function dataHora(iso: string | null | undefined, fuso = FUSO_PADRAO) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function moeda(v: number | null | undefined) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v ?? 0);
}

export const ROTULO_STATUS: Record<string, string> = {
  novo: "Novo",
  em_tentativa: "Em tentativa",
  retorno: "Retorno",
  mandar_whatsapp: "Mandar WhatsApp",
  numero_errado: "Número errado",
  sem_interesse: "Sem interesse",
  nao_ligar: "Não ligar",
  reuniao_marcada: "Reunião marcada",
  compareceu: "Compareceu",
  faltou: "Faltou",
  proposta_enviada: "Proposta enviada",
  fechado: "Fechou",
  perdido: "Perdeu",
};

export const ROTULO_SITE: Record<string, string> = {
  proprio: "Site próprio",
  rede_social: "Só rede social/link",
  sem_site: "Sem site",
};
