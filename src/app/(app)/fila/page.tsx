import type { Metadata } from "next";
import { getPerfil } from "@/lib/auth";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Fila" };

export default async function Pagina() {
  await getPerfil();
  return (
    <>
      <Cabecalho titulo="Fila" sub="Próximas ligações, na ordem certa." />
      <EmBreve etapa={3} itens={["Retornos que já venceram no topo", "Depois os leads novos abertos agora (fuso do estado do lead)", "Depois as novas tentativas liberadas, por pontuação", ]} />
    </>
  );
}
