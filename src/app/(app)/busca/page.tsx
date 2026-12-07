import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { Cabecalho } from "@/components/cabecalho";
import { Busca } from "./busca";

export const metadata: Metadata = { title: "Buscar leads" };

export default async function BuscaPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [settings, { data: uso }] = await Promise.all([
    getSettings(),
    supabase.rpc("uso_google").single<{ usadas: number; limite: number }>(),
  ]);
  return (
    <>
      <Cabecalho titulo="Buscar leads" sub="Google Maps → prévia com qualificação → importar." />
      <Busca
        nichos={settings.nichos}
        cidades={settings.cidades}
        usoInicial={{ usadas: uso?.usadas ?? 0, limite: uso?.limite ?? settings.limite_consultas_google }}
        minimoQualificado={settings.pontuacao_minima_qualificado}
      />
    </>
  );
}
