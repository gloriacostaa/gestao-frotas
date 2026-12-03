-- =====================================================================
-- Gestão de Frotas — schema, regras de negócio e segurança
-- Regras críticas ficam no banco: valem para a tela, para a API e para
-- qualquer outro cliente, inclusive em requisições simultâneas.
-- =====================================================================

-- ---------- Tabelas ----------

create table if not exists public.veiculos (
  id          uuid primary key default gen_random_uuid(),
  placa       text not null,
  marca       text not null check (length(trim(marca)) > 0),
  modelo      text not null check (length(trim(modelo)) > 0),
  km_atual    integer not null default 0 check (km_atual >= 0),
  status      text not null default 'disponivel'
              check (status in ('disponivel', 'em_uso')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Placa normalizada (maiúsculas, sem hífen): padrão antigo AAA9999 ou Mercosul AAA9A99
  constraint veiculos_placa_formato check (placa ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'),
  constraint veiculos_placa_unica unique (placa)
);

create table if not exists public.utilizacoes (
  id             uuid primary key default gen_random_uuid(),
  veiculo_id     uuid not null references public.veiculos(id),
  colaborador    text not null check (length(trim(colaborador)) > 0),
  data_saida     timestamptz not null,
  km_saida       integer not null check (km_saida >= 0),
  data_retorno   timestamptz,
  km_retorno     integer,
  km_percorrido  integer generated always as (km_retorno - km_saida) stored,
  created_at     timestamptz not null default now(),
  constraint utilizacoes_km_retorno check (km_retorno is null or km_retorno >= km_saida),
  constraint utilizacoes_data_retorno check (data_retorno is null or data_retorno >= data_saida),
  constraint utilizacoes_retorno_completo check ((data_retorno is null) = (km_retorno is null))
);

-- No máximo UMA utilização em aberto por veículo
create unique index if not exists utilizacoes_uma_aberta_por_veiculo
  on public.utilizacoes (veiculo_id) where data_retorno is null;

create index if not exists utilizacoes_veiculo_idx on public.utilizacoes (veiculo_id, data_saida desc);

-- ---------- updated_at automático ----------

create or replace function public.tg_set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists veiculos_updated_at on public.veiculos;
create trigger veiculos_updated_at before update on public.veiculos
  for each row execute function public.tg_set_updated_at();

-- ---------- Regras de negócio (transacionais) ----------
-- Erros usam códigos próprios (prefixo FROTA_) na mensagem, que a API
-- traduz em mensagens amigáveis.

create or replace function public.registrar_saida(
  p_veiculo_id  uuid,
  p_colaborador text,
  p_data_saida  timestamptz,
  p_km_saida    integer
) returns public.utilizacoes
language plpgsql as $$
declare
  v_veiculo        public.veiculos;
  v_ultimo_retorno timestamptz;
  v_utilizacao     public.utilizacoes;
begin
  -- Trava a linha do veículo: duas retiradas simultâneas não passam
  select * into v_veiculo from public.veiculos where id = p_veiculo_id for update;
  if not found then
    raise exception 'FROTA_VEICULO_NAO_ENCONTRADO';
  end if;
  if v_veiculo.status = 'em_uso' then
    raise exception 'FROTA_VEICULO_EM_USO';
  end if;
  if p_km_saida is null or p_km_saida < v_veiculo.km_atual then
    raise exception 'FROTA_KM_SAIDA_MENOR_QUE_ATUAL:%', v_veiculo.km_atual;
  end if;
  if p_data_saida > now() + interval '5 minutes' then
    raise exception 'FROTA_DATA_FUTURA';
  end if;
  select max(data_retorno) into v_ultimo_retorno
    from public.utilizacoes where veiculo_id = p_veiculo_id;
  if v_ultimo_retorno is not null and p_data_saida < v_ultimo_retorno then
    raise exception 'FROTA_DATA_ANTES_ULTIMA_DEVOLUCAO:%', v_ultimo_retorno;
  end if;

  insert into public.utilizacoes (veiculo_id, colaborador, data_saida, km_saida)
  values (p_veiculo_id, trim(p_colaborador), p_data_saida, p_km_saida)
  returning * into v_utilizacao;

  update public.veiculos
     set status = 'em_uso', km_atual = p_km_saida
   where id = p_veiculo_id;

  return v_utilizacao;
end $$;

create or replace function public.registrar_devolucao(
  p_utilizacao_id uuid,
  p_km_retorno    integer,
  p_data_retorno  timestamptz
) returns public.utilizacoes
language plpgsql as $$
declare
  v_utilizacao public.utilizacoes;
begin
  select * into v_utilizacao from public.utilizacoes where id = p_utilizacao_id for update;
  if not found then
    raise exception 'FROTA_UTILIZACAO_NAO_ENCONTRADA';
  end if;
  if v_utilizacao.data_retorno is not null then
    raise exception 'FROTA_JA_DEVOLVIDO';
  end if;
  if p_km_retorno is null or p_km_retorno < v_utilizacao.km_saida then
    raise exception 'FROTA_KM_RETORNO_MENOR_QUE_SAIDA:%', v_utilizacao.km_saida;
  end if;
  if p_data_retorno < v_utilizacao.data_saida then
    raise exception 'FROTA_DATA_RETORNO_ANTES_SAIDA';
  end if;
  if p_data_retorno > now() + interval '5 minutes' then
    raise exception 'FROTA_DATA_FUTURA';
  end if;

  -- Trava o veículo antes de alterar
  perform 1 from public.veiculos where id = v_utilizacao.veiculo_id for update;

  update public.utilizacoes
     set km_retorno = p_km_retorno, data_retorno = p_data_retorno
   where id = p_utilizacao_id
  returning * into v_utilizacao;

  update public.veiculos
     set status = 'disponivel', km_atual = p_km_retorno
   where id = v_utilizacao.veiculo_id;

  return v_utilizacao;
end $$;

-- Edição de veículo: status não é editável; km só pode subir e só com veículo disponível
create or replace function public.tg_valida_edicao_veiculo() returns trigger
language plpgsql as $$
begin
  -- Alterações feitas pelas funções de saída/devolução mudam o status junto; liberadas
  if new.status is distinct from old.status then
    return new;
  end if;
  if new.km_atual < old.km_atual then
    raise exception 'FROTA_KM_NAO_PODE_DIMINUIR:%', old.km_atual;
  end if;
  if new.km_atual <> old.km_atual and old.status = 'em_uso' then
    raise exception 'FROTA_KM_VEICULO_EM_USO';
  end if;
  return new;
end $$;

drop trigger if exists veiculos_valida_edicao on public.veiculos;
create trigger veiculos_valida_edicao before update on public.veiculos
  for each row execute function public.tg_valida_edicao_veiculo();

-- ---------- Indicadores do dashboard ----------

create or replace function public.dashboard_resumo()
returns table (total bigint, disponiveis bigint, em_uso bigint, km_total bigint)
language sql stable as $$
  select
    (select count(*) from public.veiculos),
    (select count(*) from public.veiculos where status = 'disponivel'),
    (select count(*) from public.veiculos where status = 'em_uso'),
    (select coalesce(sum(km_percorrido), 0) from public.utilizacoes where data_retorno is not null);
$$;

-- ---------- Segurança ----------
-- RLS ligado e nenhuma política para anon/authenticated:
-- só o servidor (service_role, via variável de ambiente) acessa os dados.

alter table public.veiculos    enable row level security;
alter table public.utilizacoes enable row level security;

revoke all on public.veiculos, public.utilizacoes from anon, authenticated;
revoke execute on function public.registrar_saida(uuid, text, timestamptz, integer)  from public, anon, authenticated;
revoke execute on function public.registrar_devolucao(uuid, integer, timestamptz)    from public, anon, authenticated;
revoke execute on function public.dashboard_resumo()                                 from public, anon, authenticated;
grant  execute on function public.registrar_saida(uuid, text, timestamptz, integer)  to service_role;
grant  execute on function public.registrar_devolucao(uuid, integer, timestamptz)    to service_role;
grant  execute on function public.dashboard_resumo()                                 to service_role;
