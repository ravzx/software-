import type { Metadata } from "next";
import { getPerfil } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Painel" };

export default async function Pagina() {
  await getPerfil();
  return (
    <>
      <Cabecalho titulo="Painel" sub="Seus números." />
      <EmBreve etapa={5} itens={["Caller: ligações de hoje x meta, atendidas, reuniões, comissão do mês", "Admin: funil, comparação por caller/região/cidade, melhor horário, motivos, comissões", ]} />
    </>
  );
}
