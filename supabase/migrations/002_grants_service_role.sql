-- Projetos Supabase novos não concedem privilégios automaticamente nas tabelas
-- do schema public. Os testes de integração detectaram "permission denied for
-- table veiculos". Concede acesso explícito SOMENTE ao papel do servidor;
-- anon/authenticated continuam sem acesso (RLS + revoke da migração 001).

grant usage on schema public to service_role;
grant select, insert, update on public.veiculos    to service_role;
grant select, insert, update, delete on public.utilizacoes to service_role;
grant delete on public.veiculos to service_role; -- usado apenas pela limpeza dos testes
