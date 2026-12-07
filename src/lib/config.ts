/** true quando as variáveis do Supabase foram definidas (ex.: na Vercel). */
export function supabaseConfigurado() {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}
