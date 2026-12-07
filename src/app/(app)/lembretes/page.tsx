import type { Metadata } from "next";
import { getPerfil } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Lembretes de hoje" };

export default async function Pagina() {
  await getPerfil();
  return (
    <>
      <Cabecalho titulo="Lembretes de hoje" sub="Confirmações e lembretes para mandar agora." />
      <EmBreve etapa={4} itens={["Confirmação da reunião, lembrete na véspera e 1h antes", "Mensagem para quem não atendeu 3 vezes", "Botão de WhatsApp em um clique", ]} />
    </>
  );
}
