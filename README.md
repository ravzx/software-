# Prospecção por ligação (v1)

Sistema interno: busca de empresas no Google Maps → fila de ligações → reunião de 15 min com o Ravy.

Stack: Next.js (App Router) + TypeScript + Tailwind · Supabase (Postgres, Auth, RLS) · Vercel · Google Places API (New).

> README completo (chave do Google Places, deploy) chega na etapa 6.

## Rodar localmente

Pré-requisitos: Node 20+, Docker.

```bash
npm install
cp .env.example .env.local          # preencha com as chaves do `npx supabase status`
npx supabase start                  # sobe Postgres + Auth + API local
npx supabase db reset               # aplica as migrations em supabase/migrations
npm run seed                        # cria Ravy (admin), Jonatas e Benjamin (callers)
npm run dev                         # http://localhost:3000
```

Senha inicial do seed: `trocar123` (mude com `SEED_SENHA=... npm run seed`).

## Testes

```bash
npm run test:rls     # verifica a RLS direto na API do Supabase (caller x caller, admin, anônimo)
npm run typecheck
npm run lint
```

## Perfis

- **admin**: vê e edita tudo.
- **caller**: vê só os leads atribuídos a ele. Garantido por RLS no banco (`supabase/migrations`), não só na interface.

Cadastro público fica desligado: os usuários são criados pelo seed / painel do Supabase.
O papel vem de `app_metadata.papel` (só o service role altera).
