import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-2xl font-bold">Não encontrado</h1>
      <p className="mt-2 text-base text-muted">Esta página não existe ou você não tem acesso a ela.</p>
      <Link href="/" className="btn btn-accent mt-6">Voltar ao início</Link>
    </main>
  );
}
