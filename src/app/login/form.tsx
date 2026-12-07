"use client";
import { useActionState } from "react";
import { entrar, type EstadoLogin } from "./actions";

export function FormLogin({ aviso }: { aviso?: string }) {
  const [estado, acao, pendente] = useActionState<EstadoLogin, FormData>(entrar, {});
  return (
    <form action={acao} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" inputMode="email" required className="input" defaultValue={estado.email} key={estado.email} />
      </div>
      <div>
        <label htmlFor="senha" className="label">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required className="input" />
      </div>
      {(estado.erro || aviso) && (
        <p role="alert" className="text-base text-erro">{estado.erro ?? aviso}</p>
      )}
      <button type="submit" disabled={pendente} className="btn btn-accent w-full text-lg">
        {pendente ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
