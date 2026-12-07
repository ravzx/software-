import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPerfil } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Cabecalho, EmBreve } from "@/components/cabecalho";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadPage({ params }: PageProps<"/leads/[id]">) {
  await getPerfil();
  const { id } = await params;
  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("id, nome, cidade, uf").eq("id", id).maybeSingle();
  if (!lead) notFound(); // lead de outro caller também cai aqui (RLS)
  return (
    <>
      <Cabecalho titulo={lead.nome} sub={[lead.cidade, lead.uf].filter(Boolean).join(" - ")} />
      <EmBreve
        etapa={3}
        itens={["Botão Ligar grande (tel:)", "Modal de resultado automático ao voltar para o app", "Etiquetas com ações automáticas e histórico"]}
      />
    </>
  );
}
