-- Tipo de combustível do veículo (pedido do avaliador).
alter table public.veiculos
  add column if not exists combustivel text not null default 'flex';

alter table public.veiculos drop constraint if exists veiculos_combustivel_valido;
alter table public.veiculos add constraint veiculos_combustivel_valido
  check (combustivel in ('flex', 'gasolina', 'etanol', 'diesel', 'eletrico', 'hibrido', 'gnv'));

create index if not exists veiculos_combustivel_idx on public.veiculos (combustivel);

-- Dados fictícios coerentes com os modelos
update public.veiculos set combustivel = 'diesel' where placa in ('RTY7G89', 'HJK9L01');

select placa, marca, modelo, combustivel from public.veiculos order by placa;
