# Gestão de Frotas — Design

Data: 2026-12-03 · Status: aprovado (sem login — decisão do solicitante às 09:5x; prazo 13h)

## 1. Intenção e porquê

Sistema web simplificado para uma empresa controlar sua frota: cadastrar veículos e registrar quem retirou cada veículo, quando, com quantos km, e quando devolveu. É a entrega de um teste prático de processo seletivo; será avaliado por **funcionalidade, organização do código e experiência do usuário** (permissões e relatórios avançados aparecem como diferenciais). Diretriz do solicitante: **simples, funcional e bem organizado**, valorizando a UX.

Entregáveis finais: link do sistema online na Vercel + link do repositório público no GitHub.

## 2. Objetivos

- Dashboard com: total de veículos, disponíveis, em utilização, km total percorrido nas utilizações registradas (devolvidas).
- Veículos: cadastrar, editar, consultar (placa, marca, modelo, km atual, status).
- Utilizações: registrar retirada (veículo, colaborador, data, km de saída) e devolução (km final); km percorrido calculado automaticamente; status e km do veículo atualizados automaticamente.
- Histórico de utilizações.
- Interface dividida em **abas**: Dashboard · Veículos · Utilizações · Histórico.
- **Sem login** (o enunciado diz que autenticação não é necessária). Nenhuma senha/credencial no código: a chave do banco fica só no servidor, em variável de ambiente.
- Testes automatizados que provem: status vai de *disponível* → *em uso* na retirada e volta na devolução; km do veículo é atualizado; placa duplicada é recusada; regras de km são respeitadas.

## 3. Não-objetivos

- Autenticação e permissões: fora do escopo (o enunciado dispensa). O uso é do gestor.
- Exclusão de veículos (não pedida; evita órfãos no histórico).
- Edição/exclusão de utilizações já registradas.
- Manutenção, abastecimento, multas, reservas futuras.

## 4. Anti-objetivos (falharia mesmo "funcionando")

- Regras de negócio só no front-end (burláveis via API ou duplo clique).
- Qualquer chave secreta (service role, senha do banco, senha do gestor) commitada.
- Dados reais — tudo fictício.
- Telas com erros técnicos crus ("duplicate key value violates…") em vez de mensagens claras em português.

## 5. Restrições

- Banco: **Supabase** (Postgres + Auth). Deploy: **Vercel**. Código: **GitHub** (repo público para avaliação).
- Credenciais só em variáveis de ambiente (`.env.local` local, ignorado pelo git; painel da Vercel em produção). Repo traz `.env.example` sem valores.
- O navegador **nunca** fala com o Supabase. Só as rotas de API do Next (servidor) usam `SUPABASE_SERVICE_ROLE_KEY`, lida de variável de ambiente (sem prefixo `NEXT_PUBLIC_`, então nunca vai ao bundle). RLS ligado sem políticas públicas: a chave anon não lê nem grava nada.

## 6. Abordagens consideradas

| | Abordagem | Trade-off |
|---|---|---|
| **A (escolhida)** | **Next.js (TypeScript) + Supabase**, rotas de API REST no próprio Next, regras críticas em funções Postgres | Um projeto só, deploy nativo na Vercel, regras garantidas no banco, API JSON consumível por qualquer linguagem. Stack diferente dos treinos em Python. |
| B | FastAPI (Python) + HTML/JS | Familiar ao solicitante, mas Python na Vercel é serverless com mais atrito e front sem estrutura de componentes. |
| C | React SPA falando direto com Supabase | Mais rápido, mas sem back-end próprio — o requisito pede front, back e banco. |

Escolha do solicitante: **A**. Motivo: menos atrito até a Vercel, regras no banco, camadas claras de defender na avaliação.

## 7. Arquitetura (decidido)

```
Navegador (React / Next App Router)
   │  fetch JSON
   ▼
Rotas de API Next  (/api/...)  ── validação de entrada (zod) + tradução de erros
   │  supabase-js no servidor com service_role (env var)
   ▼
Supabase Postgres  ── constraints + funções (RPC) transacionais + RLS
```

- **Stack:** Next.js (App Router) + TypeScript, Tailwind CSS, `sonner` para toasts, `zod` para validação, `@supabase/supabase-js` no servidor.
- **API REST (JSON):**
  - `GET /api/veiculos` (filtro `?busca=`, `?status=`) · `POST /api/veiculos` · `GET/PATCH /api/veiculos/[id]`
  - `GET /api/utilizacoes` (filtros `?veiculo=`, `?colaborador=`, `?de=`, `?ate=`, `?status=aberta|encerrada`)
  - `POST /api/utilizacoes` → retirada · `POST /api/utilizacoes/[id]/devolucao` → devolução
  - `GET /api/dashboard` → os 4 indicadores
  - Erros respondem `{ erro: "mensagem em português", campo?: "..." }` com status HTTP adequado (400/404/409).

### 7.1 Modelo de dados

`veiculos`
- `id uuid pk`, `placa text not null unique`, `marca text not null`, `modelo text not null`, `km_atual integer not null check (km_atual >= 0)`, `status text not null default 'disponivel' check (status in ('disponivel','em_uso'))`, `created_at`, `updated_at`.
- Placa normalizada antes de gravar: maiúsculas, sem hífen/espaço. Aceita padrão antigo `AAA9999` e Mercosul `AAA9A99` (check por regex). Exibida como digitada normalizada (ex.: `ABC1D23`).

`utilizacoes`
- `id uuid pk`, `veiculo_id uuid fk → veiculos`, `colaborador text not null`, `data_saida timestamptz not null`, `km_saida integer not null`, `data_retorno timestamptz null`, `km_retorno integer null`, `km_percorrido integer generated always as (km_retorno - km_saida) stored`, `created_at`.
- `check (km_retorno is null or km_retorno >= km_saida)`, `check (data_retorno is null or data_retorno >= data_saida)`.
- Índice único parcial: no máximo **uma utilização aberta por veículo** (`where data_retorno is null`).

### 7.2 Regras no banco (funções RPC, transacionais)

- `registrar_saida(veiculo_id, colaborador, data_saida, km_saida)`: trava a linha do veículo (`for update`); recusa se `status = 'em_uso'`; recusa se `km_saida < km_atual`; insere utilização; atualiza veículo para `em_uso` e `km_atual = km_saida`.
- *(Decisão do builder)* Datas na retirada: recusa `data_saida` no futuro e recusa `data_saida` anterior à última `data_retorno` daquele veículo (evita utilizações sobrepostas e histórico com km e datas em ordens contraditórias). Na devolução, `data_retorno` também não pode ser futura.
- `registrar_devolucao(utilizacao_id, km_retorno, data_retorno)`: recusa se já devolvida; recusa se `km_retorno < km_saida` ou data anterior à saída; fecha utilização; atualiza veículo para `disponivel` e `km_atual = km_retorno`.
- Erros levantados com códigos/mensagens identificáveis, traduzidos pela API em mensagens amigáveis.
- **Status não é editável manualmente** — só muda via retirada/devolução (evita inconsistência com o histórico). Na tela de veículo aparece como selo somente-leitura.
- **Edição de km_atual:** permitida apenas com veículo disponível e nunca para valor menor que o atual (correção para cima, ex.: veículo rodou fora do sistema). Placa/marca/modelo editáveis (placa continua única).
- **RLS** ligado nas duas tabelas, sem políticas para `anon`/`authenticated`; execução das funções revogada de `anon`/`authenticated`. Só a service_role (servidor) acessa.

### 7.3 Telas e UX

Layout: cabeçalho com nome do sistema, abas (Dashboard · Veículos · Utilizações · Histórico) como navegação por rota (`/`, `/veiculos`, `/utilizacoes`, `/historico`), Responsivo (funciona no celular).

- **Dashboard:** 4 cartões grandes (total, disponíveis, em uso, km total percorrido) + lista curta "Em uso agora" (veículo, colaborador, desde quando) com atalho para devolver.
- **Veículos:** tabela com busca por placa/marca/modelo e filtro por status; selo colorido de status; botão "Novo veículo" abre formulário (diálogo); editar pela linha. Validação inline; placa duplicada mostra erro no campo ("Já existe um veículo com a placa ABC1D23").
- **Utilizações:** dois blocos —
  - *Registrar retirada:* select mostra **só veículos disponíveis**; ao escolher, km de saída é pré-preenchido com o km atual; data/hora pré-preenchida com agora; nome do colaborador.
  - *Em andamento:* lista das utilizações abertas, cada uma com "Registrar devolução" → diálogo com km final e data; mostra em tempo real "Percorrido: X km" e bloqueia valor menor que a saída.
- **Histórico:** tabela de todas as utilizações (mais recentes primeiro): veículo, colaborador, saída (data/km), retorno (data/km), km percorrido, situação (em andamento/encerrada). Filtros por veículo, colaborador e período; total de km do filtro no rodapé. *(Diferencial leve de "relatório".)*
- Padrões gerais: formatação pt-BR (`12.345 km`, `03/12/2026 14:30`), estados de carregamento e vazio com orientação ("Nenhum veículo ainda — cadastre o primeiro"), toasts de sucesso/erro, botões desabilitados durante envio (evita duplo clique), confirmação antes da devolução.

### 7.4 Testes (decidido)

- **Vitest — integração contra o Supabase** (projeto real, dados de teste com placas prefixadas e limpeza ao final), cobrindo no mínimo:
  1. Retirada muda status `disponivel → em_uso` e `km_atual = km_saida`.
  2. Devolução muda status `em_uso → disponivel`, `km_atual = km_retorno`, `km_percorrido` correto.
  3. Retirada de veículo já em uso é recusada.
  4. `km_saida < km_atual` recusado; `km_retorno < km_saida` recusado.
  5. Placa duplicada recusada (inclusive variações `abc-1d23` vs `ABC1D23`).
  6. Dashboard soma corretamente.
- **Vitest — unitários** para normalização/validação de placa e esquemas zod.
- **Playwright — 1 fluxo ponta a ponta** pela tela (se der tempo): cadastrar veículo → retirar → ver "Em uso" → devolver → ver km atualizado e histórico.
- Credenciais de teste via `.env.test.local` (ignorado pelo git).
- *(Decisão do builder)* Os testes rodam no **mesmo projeto Supabase** da produção (evita pedir um segundo projeto). Para não sujar a demo: placas de teste com prefixo `TST`, limpeza em `afterAll` e também no início de cada execução (apaga restos de execuções que falharam); o teste do dashboard compara **diferenças** (antes/depois), não totais absolutos. Os testes usam a service_role via `.env.local`, chamando as mesmas funções que a API usa.

### 7.5 Repositório e deploy

- Estrutura: `src/app` (telas e rotas de API), `src/components`, `src/lib` (cliente Supabase, validações, formatação, tradução de erros), `supabase/migrations/*.sql` (schema, funções, RLS), `supabase/seed.sql` (dados fictícios: ~8 veículos, algumas utilizações), `tests/`.
- README: o que é, stack e porquê, como rodar, variáveis de ambiente, como rodar testes, decisões de regra, link online, seção "Como a IA foi usada" (critério de avaliação).
- Commits pequenos por etapa.
- Vercel ligada ao repositório GitHub; env vars `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` configuradas no painel.

## 8. Dependências do solicitante (bloqueios)

- `gh auth login` (GitHub) e `vercel login` — feitos pelo solicitante no terminal.
- URL e service_role key do projeto Supabase em `.env.local`; para aplicar migrations, ou o solicitante cola o SQL no SQL Editor, ou fornece a connection string do banco via env var.

## 9. Deixado para o builder

- Versões exatas das bibliotecas, organização interna de componentes, paleta/visual dentro do shadcn.
- Forma de aplicar migrations (CLI via `npx supabase`, script com `pg`, ou SQL Editor) conforme o acesso disponível.
- Paginação no histórico (só se o volume exigir).

## 10. Ordem de construção (prazo 13h)

1. Schema + funções + RLS + seed (SQL).
2. API + telas mínimas (abas, veículos, retirada/devolução, dashboard, histórico simples).
3. Testes de integração (status, km, placa, regras).
4. GitHub + Vercel no ar (até ~11h30).
5. Incrementos: filtros do histórico, polimento de UX, Playwright, README.
