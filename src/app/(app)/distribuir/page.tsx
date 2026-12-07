import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Distribuir leads" };

export default async function Pagina() {
  await requireAdmin();
  return (
    <>
      <Cabecalho titulo="Distribuir leads" sub="Entregue os leads para quem liga." />
      <EmBreve etapa={3} itens={["Manual ou automático (alternado), respeitando a região", ]} />
    </>
  );
}
