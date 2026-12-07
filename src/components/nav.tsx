"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ItemNav } from "@/lib/nav";
import { sair } from "@/app/login/actions";

function ativo(path: string, href: string) {
  return path === href || path.startsWith(href + "/");
}

export function Nav({ itens, nome, papel }: { itens: ItemNav[]; nome: string; papel: string }) {
  const path = usePathname();
  const [maisAberto, setMaisAberto] = useState(false);
  const principais = itens.filter((i) => i.mobile);
  const extras = itens.filter((i) => !i.mobile);

  return (
    <>
      {/* Computador: barra lateral */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-surface md:flex">
        <div className="px-5 py-5">
          <p className="text-lg font-bold text-accent">Prospecção</p>
          <p className="mt-1 text-base text-text">{nome}</p>
          <p className="text-sm text-muted">{papel === "admin" ? "Admin" : "Ligações"}</p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Principal">
          {itens.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-base font-medium ${
                ativo(path, i.href) ? "bg-accent/15 text-accent" : "text-text hover:bg-surface-2"
              }`}
            >
              <span aria-hidden>{i.icone}</span>
              {i.rotulo}
            </Link>
          ))}
        </nav>
        <form action={sair} className="p-3">
          <button className="btn btn-ghost w-full justify-start">Sair</button>
        </form>
      </aside>

      {/* Celular: barra inferior */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="flex">
          {principais.map((i) => (
            <li key={i.href} className="flex-1">
              <Link
                href={i.href}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium ${
                  ativo(path, i.href) ? "text-accent" : "text-muted"
                }`}
              >
                <span aria-hidden className="text-xl">{i.icone}</span>
                {i.rotulo}
              </Link>
            </li>
          ))}
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setMaisAberto((v) => !v)}
              aria-expanded={maisAberto}
              className={`flex min-h-16 w-full flex-col items-center justify-center gap-0.5 text-sm font-medium ${
                maisAberto ? "text-accent" : "text-muted"
              }`}
            >
              <span aria-hidden className="text-xl">☰</span>
              Mais
            </button>
          </li>
        </ul>
      </nav>

      {/* Celular: menu "Mais" ocupa a tela, sem ficar por cima de texto */}
      {maisAberto && (
        <div className="fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 overflow-y-auto bg-bg px-5 py-6 md:hidden">
          <p className="text-base text-muted">Conectado como</p>
          <p className="mb-5 text-lg font-semibold">{nome}</p>
          <ul className="space-y-2">
            {extras.map((i) => (
              <li key={i.href}>
                <Link href={i.href} onClick={() => setMaisAberto(false)} className="btn w-full justify-start text-lg">
                  <span aria-hidden>{i.icone}</span> {i.rotulo}
                </Link>
              </li>
            ))}
            <li>
              <form action={sair}>
                <button className="btn w-full justify-start text-lg">🚪 Sair</button>
              </form>
            </li>
          </ul>
        </div>
      )}
    </>
  );
}
