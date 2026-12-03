-- Dados FICTÍCIOS para demonstração.
-- Os veículos são inseridos e as utilizações passam pelas mesmas funções
-- da aplicação, então status e km ficam consistentes.

insert into public.veiculos (placa, marca, modelo, km_atual) values
  ('ABC1D23', 'Fiat',       'Strada Freedom',  42150),
  ('BRA2E19', 'Volkswagen', 'Saveiro Robust',  38900),
  ('QWE4F56', 'Chevrolet',  'Onix LT',         15320),
  ('RTY7G89', 'Toyota',     'Hilux SRV',       61200),
  ('UIO0H12', 'Renault',    'Kwid Zen',         8740),
  ('PAS3J45', 'Hyundai',    'HB20 Comfort',    27510),
  ('DFG6K78', 'Fiat',       'Fiorino Endurance', 53300),
  ('HJK9L01', 'Ford',       'Ranger XLS',      70480)
on conflict (placa) do nothing;

do $$
declare u public.utilizacoes;
begin
  -- Utilizações encerradas
  u := public.registrar_saida((select id from public.veiculos where placa='ABC1D23'), 'Mariana Lopes',  now() - interval '9 days', 42150);
  perform public.registrar_devolucao(u.id, 42388, now() - interval '9 days' + interval '6 hours');

  u := public.registrar_saida((select id from public.veiculos where placa='RTY7G89'), 'Carlos Ferreira', now() - interval '7 days', 61200);
  perform public.registrar_devolucao(u.id, 61745, now() - interval '5 days');

  u := public.registrar_saida((select id from public.veiculos where placa='QWE4F56'), 'Ana Beatriz Souza', now() - interval '4 days', 15320);
  perform public.registrar_devolucao(u.id, 15402, now() - interval '4 days' + interval '3 hours');

  u := public.registrar_saida((select id from public.veiculos where placa='ABC1D23'), 'Rafael Mendes', now() - interval '2 days', 42388);
  perform public.registrar_devolucao(u.id, 42519, now() - interval '2 days' + interval '8 hours');

  -- Em uso agora
  perform public.registrar_saida((select id from public.veiculos where placa='HJK9L01'), 'Juliana Prado', now() - interval '3 hours', 70480);
  perform public.registrar_saida((select id from public.veiculos where placa='BRA2E19'), 'Pedro Henrique Alves', now() - interval '1 hour', 38900);
end $$;
