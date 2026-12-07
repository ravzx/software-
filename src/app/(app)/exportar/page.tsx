import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Exportar CSV" };

export default async function Pagina() {
  await requireAdmin();
  return (
    <>
      <Cabecalho titulo="Exportar CSV" sub="Leads e tentativas com filtros." />
      <EmBreve etapa={5} itens={["CSV de leads e de tentativas com os filtros aplicados", ]} />
    </>
  );
}
