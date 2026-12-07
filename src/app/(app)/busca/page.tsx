import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Buscar leads" };

export default async function Pagina() {
  await requireAdmin();
  return (
    <>
      <Cabecalho titulo="Buscar leads" sub="Google Places com controle de custo." />
      <EmBreve etapa={2} itens={["Palavra-chave, cidade/UF e 1 a 3 páginas", "Prévia com qualificação antes de importar", "Contador X de Y consultas no mês, com bloqueio no limite", ]} />
    </>
  );
}
