-- =====================================================================
-- Etapa 2: controle de custo do Google Places e importação de leads
-- =====================================================================

create or replace function public.mes_atual()
returns text
language sql
stable
as $$
  select to_char(now() at time zone 'America/Bahia', 'YYYY-MM');
$$;

-- Reserva 1 consulta ao Google ANTES de chamar a API.
-- Atômica: duas buscas simultâneas não passam do limite.
create or replace function public.reservar_consulta_google()
returns table (ok boolean, usadas int, limite int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mes text := public.mes_atual();
  v_lim int;
  v_usadas int;
begin
  if not public.is_admin() then
    raise exception 'Somente o admin pode buscar leads' using errcode = '42501';
  end if;
  select limite_consultas_google into v_lim from public.settings where id = 1;
  insert into public.api_usage (mes) values (v_mes) on conflict (mes) do nothing;

  update public.api_usage
     set requisicoes = requisicoes + 1, updated_at = now()
   where mes = v_mes and requisicoes < v_lim
  returning requisicoes into v_usadas;

  if found then
    return query select true, v_usadas, v_lim;
  else
    select requisicoes into v_usadas from public.api_usage where mes = v_mes;
    return query select false, v_usadas, v_lim;
  end if;
end;
$$;

-- Uso do mês (para o contador "X de Y")
create or replace function public.uso_google()
returns table (usadas int, limite int, mes text)
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select requisicoes from public.api_usage where mes = public.mes_atual()), 0),
         (select limite_consultas_google from public.settings where id = 1),
         public.mes_atual()
  where public.is_admin();
$$;

-- Importa leads já tratados. Pula duplicados (place_id ou telefone) e
-- telefones bloqueados ("não ligar mais").
create or replace function public.importar_leads(p_leads jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  v_ins int := 0;
  v_dup int := 0;
  v_bloq int := 0;
  v_n int;
begin
  if not public.is_admin() then
    raise exception 'Somente o admin pode importar leads' using errcode = '42501';
  end if;

  for r in
    select * from jsonb_to_recordset(p_leads) as x (
      place_id text, nome text, endereco text, cidade text, uf text, regiao text, nicho text,
      lat double precision, lng double precision, telefone_e164 text, telefone_original text,
      telefone_tipo public.tipo_telefone, site_url text, site_situacao public.situacao_site,
      nota numeric, avaliacoes int, maps_url text, horario_funcionamento jsonb,
      business_status text, tipo_principal text, avaliacoes_texto jsonb, pontuacao int
    )
  loop
    if r.business_status is not null and r.business_status <> 'OPERATIONAL' then
      continue;
    end if;
    if r.telefone_e164 is not null
       and exists (select 1 from public.do_not_call d where d.telefone_e164 = r.telefone_e164) then
      v_bloq := v_bloq + 1;
      continue;
    end if;

    insert into public.leads (
      place_id, nome, endereco, cidade, uf, regiao, nicho, lat, lng, telefone_e164,
      telefone_original, telefone_tipo, site_url, site_situacao, nota, avaliacoes, maps_url,
      horario_funcionamento, business_status, tipo_principal, avaliacoes_texto, pontuacao, importado_por
    ) values (
      r.place_id, r.nome, r.endereco, r.cidade, upper(left(r.uf, 2)), nullif(trim(r.regiao), ''), r.nicho,
      r.lat, r.lng, r.telefone_e164, r.telefone_original, r.telefone_tipo, r.site_url,
      coalesce(r.site_situacao, 'sem_site'), round(r.nota, 1), coalesce(r.avaliacoes, 0), r.maps_url,
      r.horario_funcionamento, r.business_status, r.tipo_principal, r.avaliacoes_texto,
      greatest(0, least(100, coalesce(r.pontuacao, 0))), auth.uid()
    )
    on conflict do nothing;

    get diagnostics v_n = row_count;
    if v_n > 0 then v_ins := v_ins + 1; else v_dup := v_dup + 1; end if;
  end loop;

  return jsonb_build_object('inseridos', v_ins, 'duplicados', v_dup, 'bloqueados', v_bloq);
end;
$$;

revoke execute on function public.reservar_consulta_google() from public, anon;
revoke execute on function public.uso_google() from public, anon;
revoke execute on function public.importar_leads(jsonb) from public, anon;
grant execute on function public.reservar_consulta_google() to authenticated;
grant execute on function public.uso_google() to authenticated;
grant execute on function public.importar_leads(jsonb) to authenticated;
