import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Configurações" };

export default async function Pagina() {
  await requireAdmin();
  return (
    <>
      <Cabecalho titulo="Configurações" sub="Metas, pesos, comissões, limite do Google, mensagens e roteiro." />
      <EmBreve etapa={2} itens={["Pesos da pontuação e limite de consultas (etapa 2)", "Agenda e modelos de mensagem (etapa 4)", "Roteiro, objeções, metas e comissões (etapa 5)", ]} />
    </>
  );
}
