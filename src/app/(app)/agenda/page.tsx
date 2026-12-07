import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Minha agenda" };

export default async function Pagina() {
  await requireAdmin();
  return (
    <>
      <Cabecalho titulo="Minha agenda" sub="Reuniões do dia e horários livres." />
      <EmBreve etapa={4} itens={["Blocos livres por dia da semana, duração e bloqueios", "Reuniões do dia com link para a ficha do lead", ]} />
    </>
  );
}
