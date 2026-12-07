import type { Metadata } from "next";
import Link from "next/link";
import { getPerfil } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Cabecalho } from "@/components/cabecalho";
import { ROTULO_SITE, ROTULO_STATUS } from "@/lib/formato";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage() {
  const perfil = await getPerfil();
  const supabase = await createClient();
  // A RLS garante que o caller só recebe os leads dele.
  const { data: leads, error } = await supabase
    .from("leads")
    .select("id, nome, cidade, uf, status, pontuacao, site_situacao, caller_id")
    .order("pontuacao", { ascending: false })
    .limit(200);

  return (
    <>
      <Cabecalho
        titulo={perfil.papel === "admin" ? "Leads" : "Meus leads"}
        sub={`${leads?.length ?? 0} lead(s) visíveis para você.`}
      />
      {error && <p className="text-erro">Erro ao carregar: {error.message}</p>}
      {!leads?.length ? (
        <div className="card text-base text-muted">Nenhum lead por aqui ainda.</div>
      ) : (
        <ul className="space-y-2">
          {leads.map((l) => (
            <li key={l.id}>
              <Link href={`/leads/${l.id}`} className="card block hover:border-muted">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">{l.nome}</p>
                    <p className="text-base text-muted">
                      {[l.cidade, l.uf].filter(Boolean).join(" - ")} · {ROTULO_SITE[l.site_situacao]}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-accent">{l.pontuacao}</p>
                    <p className="chip mt-1">{ROTULO_STATUS[l.status]}</p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
