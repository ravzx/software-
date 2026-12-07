import type { Metadata } from "next";
import { FormLogin } from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { erro } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8">
        <p className="text-base font-semibold text-accent">Prospecção</p>
        <h1 className="mt-1 text-3xl font-bold">Entrar</h1>
        <p className="mt-2 text-base text-muted">Use o e-mail e a senha que o admin criou para você.</p>
      </div>
      <div className="card">
        <FormLogin aviso={erro === "inativo" ? "Seu acesso está desativado. Fale com o admin." : undefined} />
      </div>
    </main>
  );
}
