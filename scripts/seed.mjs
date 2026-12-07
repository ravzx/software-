// Cria os 3 usuários iniciais. Rode: npm run seed
// Usa SUPABASE_SERVICE_ROLE_KEY (só na sua máquina, nunca no navegador).
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (.env.local).");
  process.exit(1);
}
const senha = process.env.SEED_SENHA || "trocar123";
const dominio = process.env.SEED_DOMINIO || "exemplo.com";
const sb = createClient(url, key, { auth: { persistSession: false } });

const usuarios = [
  { email: `ravy@${dominio}`, nome: "Ravy", papel: "admin" },
  { email: `jonatas@${dominio}`, nome: "Jonatas", papel: "caller" },
  { email: `benjamin@${dominio}`, nome: "Benjamin", papel: "caller" },
];

const { data: lista, error: erroLista } = await sb.auth.admin.listUsers({ perPage: 1000 });
if (erroLista) throw erroLista;

for (const u of usuarios) {
  const existente = lista.users.find((x) => x.email === u.email);
  if (existente) {
    console.log(`= ${u.email} já existe`);
    await sb.auth.admin.updateUserById(existente.id, { app_metadata: { papel: u.papel } });
    await sb.from("profiles").update({ nome: u.nome, papel: u.papel }).eq("id", existente.id);
    continue;
  }
  const { error } = await sb.auth.admin.createUser({
    email: u.email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome: u.nome },
    app_metadata: { papel: u.papel },
  });
  if (error) throw error;
  console.log(`+ ${u.email} (${u.papel})`);
}
console.log(`\nSenha inicial: ${senha} — troque depois do primeiro acesso.`);
