import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { Cabecalho } from "@/components/cabecalho";
import { FormConfig } from "./form";

export const metadata: Metadata = { title: "Configurações" };

export default async function ConfigPage() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <>
      <Cabecalho titulo="Configurações" sub="Pontuação, custo do Google, presets de busca, metas e comissões." />
      <FormConfig s={s} />
    </>
  );
}
