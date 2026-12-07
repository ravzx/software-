-- =====================================================================
-- Prospecção por ligação — esquema base
-- Datas sempre em UTC (timestamptz). A interface mostra em America/Bahia.
-- =====================================================================

create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.papel_usuario as enum ('admin', 'caller');

create type public.status_lead as enum (
  'novo',             -- importado, nunca ligado
  'em_tentativa',     -- não atendeu, aguardando próximo período
  'retorno',          -- retorno agendado (não é o dono / ligar mais tarde)
  'mandar_whatsapp',  -- 3 tentativas sem atender
  'numero_errado',
  'sem_interesse',
  'nao_ligar',        -- telefone bloqueado para sempre
  'reuniao_marcada',
  'compareceu',
  'faltou',
  'proposta_enviada',
  'fechado',
  'perdido'
);

create type public.etiqueta_resultado as enum (
  -- ligação (caller ou admin)
  'nao_atendeu',
  'numero_errado',
  'nao_e_o_dono',
  'ligar_mais_tarde',
  'sem_interesse',
  'nao_ligar_mais',
  'reuniao_marcada',
  -- pós-reunião (só admin)
  'compareceu',
  'faltou',
  'proposta_enviada',
  'fechou',
  'perdeu'
);

create type public.situacao_site as enum ('proprio', 'rede_social', 'sem_site');
create type public.tipo_telefone as enum ('celular', 'fixo');
create type public.tipo_reuniao as enum ('whatsapp_video', 'google_meet', 'presencial');
create type public.status_reuniao as enum ('agendada', 'compareceu', 'faltou', 'cancelada', 'remarcada');

-- ---------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  papel public.papel_usuario not null default 'caller',
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

-- Cria o perfil quando um usuário é criado no Auth.
-- O papel vem de app_metadata (só o service role consegue definir),
-- nunca de user_metadata (que o próprio usuário controla).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nome, papel)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), split_part(new.email, '@', 1)),
    case when new.raw_app_meta_data ->> 'papel' = 'admin' then 'admin'::public.papel_usuario
         else 'caller'::public.papel_usuario end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- O Auth grava app_metadata depois do insert; mantém o papel sincronizado.
create or replace function public.handle_user_papel()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.raw_app_meta_data ->> 'papel' in ('admin', 'caller') then
    update public.profiles
       set papel = (new.raw_app_meta_data ->> 'papel')::public.papel_usuario
     where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_papel
  after update of raw_app_meta_data on auth.users
  for each row
  when (old.raw_app_meta_data ->> 'papel' is distinct from new.raw_app_meta_data ->> 'papel')
  execute function public.handle_user_papel();

-- Funções auxiliares usadas nas políticas (security definer evita recursão de RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and papel = 'admin' and ativo
  );
$$;

create or replace function public.is_ativo()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and ativo);
$$;

-- ---------------------------------------------------------------------
-- Configurações (linha única)
-- ---------------------------------------------------------------------
create table public.settings (
  id smallint primary key default 1 check (id = 1),
  nome_empresa text not null default 'Nossa Empresa',
  meta_ligacoes_dia int not null default 50 check (meta_ligacoes_dia > 0),
  limite_consultas_google int not null default 900 check (limite_consultas_google >= 0),
  -- pesos da pontuação
  peso_sem_site int not null default 35,
  peso_rede_social int not null default 25,
  peso_celular int not null default 25,
  peso_muitas_avaliacoes int not null default 20,
  min_avaliacoes_muitas int not null default 20,
  peso_nota_alta int not null default 10,
  nota_alta_min numeric(2,1) not null default 4.3,
  peso_poucas_avaliacoes int not null default -20,
  max_avaliacoes_poucas int not null default 5,
  pontuacao_minima_qualificado int not null default 50,
  -- comissões
  comissao_reuniao_realizada numeric(10,2) not null default 0,
  comissao_venda_fechada numeric(10,2) not null default 0,
  -- agenda
  duracao_reuniao_min int not null default 15 check (duracao_reuniao_min between 5 and 240),
  -- presets da busca (nada fixo no código)
  nichos text[] not null default array['instalação de ar condicionado', 'higienização de ar condicionado'],
  cidades jsonb not null default '[]'::jsonb, -- [{ "cidade": "Salvador", "uf": "BA", "regiao": "Bahia" }]
  updated_at timestamptz not null default now()
);

insert into public.settings (id) values (1);

-- ---------------------------------------------------------------------
-- Uso da API do Google (controle de custo)
-- ---------------------------------------------------------------------
create table public.api_usage (
  mes text primary key check (mes ~ '^\d{4}-\d{2}$'), -- 'YYYY-MM' (mês de America/Bahia)
  requisicoes int not null default 0,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  place_id text unique,
  nome text not null,
  endereco text,
  cidade text,
  uf char(2),
  regiao text,
  nicho text,
  lat double precision,
  lng double precision,
  telefone_e164 text,
  telefone_original text,
  telefone_tipo public.tipo_telefone,
  site_url text,
  site_situacao public.situacao_site not null default 'sem_site',
  nota numeric(2,1),
  avaliacoes int not null default 0,
  maps_url text,
  horario_funcionamento jsonb,   -- regularOpeningHours bruto
  business_status text,
  tipo_principal text,
  avaliacoes_texto jsonb,        -- places.reviews (opcional)
  pontuacao int not null default 0,
  nome_dono text,
  link_site_demo text,           -- {link_site} nas mensagens
  status public.status_lead not null default 'novo',
  tentativas int not null default 0,
  proxima_tentativa_em timestamptz,
  retorno_em timestamptz,
  caller_id uuid references public.profiles (id) on delete set null,
  atribuido_em timestamptz,
  travado_por uuid references public.profiles (id) on delete set null,
  travado_ate timestamptz,
  motivo_sem_interesse text,
  motivo_perda text,
  valor_implantacao numeric(10,2),
  valor_mensalidade numeric(10,2),
  fechado_em timestamptz,
  ultima_ligacao_em timestamptz,
  importado_por uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Deduplicação por telefone normalizado
create unique index leads_telefone_e164_key on public.leads (telefone_e164) where telefone_e164 is not null;
create index leads_caller_status_idx on public.leads (caller_id, status);
create index leads_status_idx on public.leads (status);
create index leads_regiao_idx on public.leads (regiao);

-- ---------------------------------------------------------------------
-- Tentativas / resultados
-- ---------------------------------------------------------------------
create table public.call_attempts (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  caller_id uuid references public.profiles (id) on delete set null,
  tipo text not null default 'ligacao' check (tipo in ('ligacao', 'pos_reuniao')),
  iniciado_em timestamptz not null default now(),
  duracao_seg int check (duracao_seg is null or duracao_seg >= 0),
  etiqueta public.etiqueta_resultado not null,
  anotacao text,
  dados jsonb not null default '{}'::jsonb, -- motivo, retorno_em, nome_dono, valores...
  created_at timestamptz not null default now()
);

create index call_attempts_lead_idx on public.call_attempts (lead_id, created_at desc);
create index call_attempts_caller_idx on public.call_attempts (caller_id, iniciado_em);
create index call_attempts_iniciado_idx on public.call_attempts (iniciado_em);

-- ---------------------------------------------------------------------
-- Agenda
-- ---------------------------------------------------------------------
create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  dia_semana smallint not null check (dia_semana between 0 and 6), -- 0 = domingo
  hora_inicio time not null,
  hora_fim time not null,
  created_at timestamptz not null default now(),
  check (hora_fim > hora_inicio)
);

create table public.availability_blocks (
  id uuid primary key default gen_random_uuid(),
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text,
  created_at timestamptz not null default now(),
  check (fim > inicio)
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  caller_id uuid references public.profiles (id) on delete set null, -- quem marcou
  inicio timestamptz not null,
  fim timestamptz not null,
  tipo public.tipo_reuniao not null default 'whatsapp_video',
  status public.status_reuniao not null default 'agendada',
  link text,
  observacao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fim > inicio),
  -- Impede dois agendamentos no mesmo horário (restrição no banco)
  constraint meetings_sem_sobreposicao exclude using gist (
    tstzrange(inicio, fim, '[)') with &&
  ) where (status in ('agendada', 'compareceu'))
);

create index meetings_inicio_idx on public.meetings (inicio);
create index meetings_lead_idx on public.meetings (lead_id);

-- ---------------------------------------------------------------------
-- Mensagens, roteiro, objeções
-- ---------------------------------------------------------------------
create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  chave text not null unique, -- link_site, confirmacao, lembrete_vespera, lembrete_1h, nao_atendeu
  nome text not null,
  texto text not null,
  ordem int not null default 0,
  ativo boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.message_log (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  meeting_id uuid references public.meetings (id) on delete cascade,
  chave text not null,
  enviado_por uuid references public.profiles (id) on delete set null,
  enviado_em timestamptz not null default now()
);

create index message_log_lead_idx on public.message_log (lead_id);
create index message_log_meeting_idx on public.message_log (meeting_id, chave);

create table public.call_scripts (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  texto text not null,
  ativo boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.objection_cards (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  texto text not null,
  ordem int not null default 0,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Não ligar mais
-- ---------------------------------------------------------------------
create table public.do_not_call (
  telefone_e164 text primary key,
  motivo text,
  criado_por uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger leads_touch before update on public.leads for each row execute function public.touch_updated_at();
create trigger meetings_touch before update on public.meetings for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings for each row execute function public.touch_updated_at();
create trigger templates_touch before update on public.message_templates for each row execute function public.touch_updated_at();
create trigger scripts_touch before update on public.call_scripts for each row execute function public.touch_updated_at();
create trigger objections_touch before update on public.objection_cards for each row execute function public.touch_updated_at();

-- =====================================================================
-- Row Level Security
-- Regra geral: admin vê e edita tudo. Caller vê só o que é dele.
-- Escritas do caller passam por funções (RPC) que validam a posse do lead.
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.api_usage enable row level security;
alter table public.leads enable row level security;
alter table public.call_attempts enable row level security;
alter table public.availability_rules enable row level security;
alter table public.availability_blocks enable row level security;
alter table public.meetings enable row level security;
alter table public.message_templates enable row level security;
alter table public.message_log enable row level security;
alter table public.call_scripts enable row level security;
alter table public.objection_cards enable row level security;
alter table public.do_not_call enable row level security;

-- Nenhum acesso anônimo a nada
revoke all on all tables in schema public from anon;

-- profiles: todos os usuários logados veem nomes/papéis (para exibir quem ligou);
-- só admin altera.
create policy profiles_select on public.profiles for select to authenticated using (public.is_ativo());
create policy profiles_admin_update on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- settings: leitura para todos logados (meta, comissão); escrita só admin
create policy settings_select on public.settings for select to authenticated using (public.is_ativo());
create policy settings_admin_update on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- api_usage: só admin
create policy api_usage_admin on public.api_usage for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- leads: caller só vê os atribuídos a ele; escrita direta só admin
create policy leads_select on public.leads for select to authenticated
  using (public.is_admin() or (caller_id = auth.uid() and public.is_ativo()));
create policy leads_admin_insert on public.leads for insert to authenticated with check (public.is_admin());
create policy leads_admin_update on public.leads for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy leads_admin_delete on public.leads for delete to authenticated using (public.is_admin());

-- call_attempts: caller vê as tentativas dos leads dele; inserção via RPC
create policy attempts_select on public.call_attempts for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.leads l where l.id = lead_id and l.caller_id = auth.uid())
  );
create policy attempts_admin_all on public.call_attempts for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- agenda: regras e bloqueios só admin (caller vê horários livres via função)
create policy rules_admin on public.availability_rules for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy blocks_admin on public.availability_blocks for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- meetings: caller vê só as reuniões dos leads dele; marcação via RPC
create policy meetings_select on public.meetings for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.leads l where l.id = lead_id and l.caller_id = auth.uid())
  );
create policy meetings_admin_all on public.meetings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- modelos, roteiro e objeções: leitura para todos logados, escrita só admin
create policy templates_select on public.message_templates for select to authenticated using (public.is_ativo());
create policy templates_admin on public.message_templates for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy scripts_select on public.call_scripts for select to authenticated using (public.is_ativo());
create policy scripts_admin on public.call_scripts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy objections_select on public.objection_cards for select to authenticated using (public.is_ativo());
create policy objections_admin on public.objection_cards for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- message_log: caller vê/insere os registros dos leads dele
create policy msglog_select on public.message_log for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.leads l where l.id = lead_id and l.caller_id = auth.uid())
  );
create policy msglog_insert on public.message_log for insert to authenticated
  with check (
    enviado_por = auth.uid()
    and (
      public.is_admin()
      or exists (select 1 from public.leads l where l.id = lead_id and l.caller_id = auth.uid())
    )
  );
create policy msglog_admin_delete on public.message_log for delete to authenticated using (public.is_admin());

-- do_not_call: só admin lê/edita diretamente (caller bloqueia via RPC do resultado)
create policy dnc_admin on public.do_not_call for all to authenticated using (public.is_admin()) with check (public.is_admin());
