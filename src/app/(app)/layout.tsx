import { getPerfil } from "@/lib/auth";
import { itensNav } from "@/lib/nav";
import { Nav } from "@/components/nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const perfil = await getPerfil();
  return (
    <div className="min-h-dvh">
      <Nav itens={itensNav(perfil.papel)} nome={perfil.nome} papel={perfil.papel} />
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:ml-60 md:px-8 md:pb-10">
        {children}
      </main>
    </div>
  );
}
