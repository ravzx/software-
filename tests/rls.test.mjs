// Verifica a RLS direto na API do Supabase (sem passar pela interface).
// Rode com o Supabase local e o seed aplicados: npm run test:rls
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { test, before, after } from "node:test";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
const senha = process.env.SEED_SENHA || "trocar123";
const dominio = process.env.SEED_DOMINIO || "exemplo.com";
const admin = createClient(url, service, { auth: { persistSession: false } });

async function login(nome) {
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await c.auth.signInWithPassword({ email: `${nome}@${dominio}`, password: senha });
  if (error) throw error;
  return { c, id: data.user.id };
}

let jon, ben, ravy;
const ids = [];

before(async () => {
  jon = await login("jonatas");
  ben = await login("benjamin");
  ravy = await login("ravy");
  const { data, error } = await admin
    .from("leads")
    .insert([
      { place_id: "teste-rls-1", nome: "TESTE RLS Jonatas", caller_id: jon.id },
      { place_id: "teste-rls-2", nome: "TESTE RLS Benjamin", caller_id: ben.id },
      { place_id: "teste-rls-3", nome: "TESTE RLS sem dono" },
    ])
    .select("id");
  if (error) throw error;
  ids.push(...data.map((d) => d.id));
});

after(async () => {
  await admin.from("leads").delete().in("id", ids);
});

test("caller só enxerga os próprios leads", async () => {
  const { data } = await jon.c.from("leads").select("nome").like("place_id", "teste-rls-%");
  assert.deepEqual(data.map((d) => d.nome), ["TESTE RLS Jonatas"]);
});

test("caller não lê lead de outro caller nem pelo id", async () => {
  const { data } = await jon.c.from("leads").select("id").eq("id", ids[1]);
  assert.equal(data.length, 0);
});

test("caller não consegue alterar nem se atribuir lead", async () => {
  await jon.c.from("leads").update({ caller_id: jon.id }).eq("id", ids[1]);
  await jon.c.from("leads").update({ nome: "hackeado" }).eq("id", ids[0]);
  const { data } = await admin.from("leads").select("nome, caller_id").in("id", ids.slice(0, 2)).order("place_id");
  assert.equal(data[0].nome, "TESTE RLS Jonatas");
  assert.equal(data[1].caller_id, ben.id);
});

test("caller não consegue virar admin", async () => {
  await jon.c.from("profiles").update({ papel: "admin" }).eq("id", jon.id);
  const { data } = await admin.from("profiles").select("papel").eq("id", jon.id).single();
  assert.equal(data.papel, "caller");
});

test("caller não lê regras de agenda, uso da API nem lista de bloqueio", async () => {
  for (const t of ["availability_rules", "api_usage", "do_not_call"]) {
    const { data } = await jon.c.from(t).select("*");
    assert.equal(data.length, 0, t);
  }
});

test("admin enxerga todos os leads", async () => {
  const { data } = await ravy.c.from("leads").select("nome").like("place_id", "teste-rls-%");
  assert.equal(data.length, 3);
});

test("anônimo não lê nada", async () => {
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const { data } = await c.from("leads").select("id");
  assert.ok(!data || data.length === 0);
});

test("caller não reserva consulta do Google nem importa leads", async () => {
  const r1 = await jon.c.rpc("reservar_consulta_google");
  assert.ok(r1.error, "reservar deveria falhar");
  const r2 = await jon.c.rpc("importar_leads", { p_leads: [{ place_id: "x-caller", nome: "x" }] });
  assert.ok(r2.error, "importar deveria falhar");
  const { data } = await admin.from("leads").select("id").eq("place_id", "x-caller");
  assert.equal(data.length, 0);
});

test("importação pula duplicado por telefone e telefone bloqueado", async () => {
  await admin.from("do_not_call").upsert({ telefone_e164: "+5571999990002" });
  const { data, error } = await ravy.c.rpc("importar_leads", {
    p_leads: [
      { place_id: "teste-imp-1", nome: "A", telefone_e164: "+5571999990001", business_status: "OPERATIONAL" },
      { place_id: "teste-imp-2", nome: "B", telefone_e164: "+5571999990001", business_status: "OPERATIONAL" },
      { place_id: "teste-imp-3", nome: "C", telefone_e164: "+5571999990002", business_status: "OPERATIONAL" },
      { place_id: "teste-imp-4", nome: "D", business_status: "CLOSED_PERMANENTLY" },
    ],
  });
  await admin.from("leads").delete().like("place_id", "teste-imp-%");
  await admin.from("do_not_call").delete().eq("telefone_e164", "+5571999990002");
  assert.ifError(error);
  assert.deepEqual(data, { inseridos: 1, duplicados: 1, bloqueados: 1 });
});
