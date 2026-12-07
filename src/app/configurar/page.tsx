import type { Metadata } from "next";

export const metadata: Metadata = { title: "Configuração pendente" };

const VARS = [
  ["NEXT_PUBLIC_SUPABASE_URL", "Supabase → Project Settings → API → Project URL"],
  ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "Supabase → Project Settings → API → anon / publishable key"],
  ["SUPABASE_SERVICE_ROLE_KEY", "Supabase → Project Settings → API → service_role / secret key (só servidor)"],
  ["GOOGLE_PLACES_API_KEY", "Google Cloud → APIs e serviços → Credenciais (só servidor)"],
];

export default function Configurar() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <p className="text-base font-semibold text-accent">Prospecção</p>
      <h1 className="mt-1 text-3xl font-bold">Configuração pendente</h1>
      <p className="mt-3 text-base text-muted">
        O app está no ar, mas ainda não está ligado a um banco Supabase. Defina as variáveis abaixo em
        Vercel → Project → Settings → Environment Variables e faça um novo deploy.
      </p>
      <ul className="mt-6 space-y-3">
        {VARS.map(([nome, onde]) => (
          <li key={nome} className="card">
            <p className="font-mono text-base font-semibold break-all">{nome}</p>
            <p className="mt-1 text-base text-muted">{onde}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
