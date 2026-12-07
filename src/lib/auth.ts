import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Papel = "admin" | "caller";
export type Perfil = { id: string; nome: string; papel: Papel; email: string | null };

/** Usuário logado + perfil. Redireciona para /login se não houver sessão. */
export const getPerfil = cache(async (): Promise<Perfil> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, nome, papel, ativo")
    .eq("id", auth.user.id)
    .single();
  if (!perfil || !perfil.ativo) redirect("/login?erro=inativo");
  return { id: perfil.id, nome: perfil.nome, papel: perfil.papel, email: auth.user.email ?? null };
});

/** Para páginas e ações só do admin. */
export async function requireAdmin(): Promise<Perfil> {
  const perfil = await getPerfil();
  if (perfil.papel !== "admin") redirect("/");
  return perfil;
}
