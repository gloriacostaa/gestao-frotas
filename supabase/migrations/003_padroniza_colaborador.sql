-- Padroniza o nome do colaborador: "ana  beatriz DA souza" -> "Ana Beatriz da Souza".
-- Fica no banco para valer para qualquer cliente (tela, API, outra linguagem).
-- A mesma regra existe em src/lib/nome.ts para a tela formatar enquanto digita.

create or replace function public.formatar_nome(p_nome text) returns text
language sql immutable as $$
  select string_agg(
           case
             when i > 1 and w in ('da', 'de', 'do', 'das', 'dos', 'e') then w
             else upper(left(w, 1)) || substr(w, 2)
           end,
           ' ' order by i)
    from unnest(string_to_array(lower(regexp_replace(trim(p_nome), '\s+', ' ', 'g')), ' '))
         with ordinality as t(w, i);
$$;

create or replace function public.tg_formatar_colaborador() returns trigger
language plpgsql as $$
begin
  new.colaborador := public.formatar_nome(new.colaborador);
  return new;
end $$;

drop trigger if exists utilizacoes_formatar_colaborador on public.utilizacoes;
create trigger utilizacoes_formatar_colaborador
  before insert or update of colaborador on public.utilizacoes
  for each row execute function public.tg_formatar_colaborador();

-- Corrige os registros já gravados (ex.: "ana" -> "Ana")
update public.utilizacoes
   set colaborador = public.formatar_nome(colaborador)
 where colaborador is distinct from public.formatar_nome(colaborador);

select colaborador, count(*) from public.utilizacoes group by 1 order by 1;
