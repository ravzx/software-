import type { Papel } from "@/lib/auth";

export type ItemNav = { href: string; rotulo: string; icone: string; mobile?: boolean };

const CALLER: ItemNav[] = [
  { href: "/fila", rotulo: "Fila", icone: "📞", mobile: true },
  { href: "/leads", rotulo: "Meus leads", icone: "📋", mobile: true },
  { href: "/lembretes", rotulo: "Lembretes", icone: "🔔", mobile: true },
  { href: "/painel", rotulo: "Painel", icone: "📊", mobile: true },
];

const ADMIN: ItemNav[] = [
  { href: "/painel", rotulo: "Painel", icone: "📊", mobile: true },
  { href: "/agenda", rotulo: "Minha agenda", icone: "📅", mobile: true },
  { href: "/lembretes", rotulo: "Lembretes", icone: "🔔", mobile: true },
  { href: "/leads", rotulo: "Leads", icone: "📋", mobile: true },
  { href: "/busca", rotulo: "Buscar leads", icone: "🔎" },
  { href: "/distribuir", rotulo: "Distribuir", icone: "🔀" },
  { href: "/fila", rotulo: "Fila", icone: "📞" },
  { href: "/exportar", rotulo: "Exportar CSV", icone: "⬇️" },
  { href: "/config", rotulo: "Configurações", icone: "⚙️" },
];

export function itensNav(papel: Papel): ItemNav[] {
  return papel === "admin" ? ADMIN : CALLER;
}
