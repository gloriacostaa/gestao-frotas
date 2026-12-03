# 🚗 Gestão de Frotas

Sistema web simplificado para gerenciar a frota de veículos de uma empresa: cadastro de veículos e controle das utilizações (retirada e devolução) pelos colaboradores.

**🔗 Online:** https://gestao-frotas-steel.vercel.app

**📦 Código:** https://github.com/gloriacostaa/gestao-frotas

> Todos os dados são fictícios.

📘 **Documentação:** [Manual do usuário (com telas)](docs/MANUAL.md) · [Documentação técnica](docs/TECNICO.md) · [Design e decisões](docs/superpowers/specs/2026-12-03-gestao-frotas-design.md)

![Dashboard](docs/img/01-dashboard.png)

## Funcionalidades

| Aba | O que faz |
|---|---|
| **Dashboard** | Total de veículos, disponíveis, em utilização, km total percorrida nas utilizações encerradas e lista "Em uso agora". |
| **Veículos** | Cadastrar, editar e consultar (busca por placa/marca/modelo e filtro por status). Marca escolhida de uma lista com sugestões; modelos sugeridos pela marca. Botões **Retirar**/**Devolver** direto na linha. |
| **Utilizações** | Registrar retirada (veículo, colaborador, data, km de saída) e devolução (km final), com km percorrida calculada na hora e confirmação quando passa de 1.000 km. |
| **Histórico** | Todas as utilizações, com filtros por veículo, colaborador, período e situação, e total de km do filtro. |

### Regras de negócio (garantidas no banco)

- Placa única — `ABC-1D23`, `abc1d23` e `ABC1D23` são a mesma placa.
- Não é possível retirar um veículo que já está em utilização (inclusive com dois cliques simultâneos: a linha do veículo é travada na transação).
- Km de saída não pode ser menor que a km atual do veículo; km de retorno não pode ser menor que a de saída.
- Na retirada o status vai para **em uso** e a km do veículo é atualizada; na devolução volta para **disponível** com a km final.
- Status não é editado manualmente (só muda por retirada/devolução). A km de um veículo só pode ser corrigida para cima e com ele disponível.
- Datas: não aceita data futura, devolução antes da saída, nem retirada anterior à última devolução do veículo.

## Stack e por quê

- **Next.js (App Router) + TypeScript** — front-end e back-end (rotas de API REST) no mesmo projeto, com deploy nativo na Vercel.
- **Supabase (Postgres)** — persistência; regras críticas em *constraints* e funções SQL transacionais (`registrar_saida`, `registrar_devolucao`), então valem para qualquer cliente.
- **Tailwind CSS** — interface responsiva; **zod** — validação de entrada; **sonner** — notificações.
- **Vitest** — testes unitários e de integração contra o banco real.

A API é REST/JSON, então pode ser consumida por qualquer outra linguagem:

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/dashboard` | Indicadores |
| GET / POST | `/api/veiculos` | Listar (`?busca=`, `?status=`) / cadastrar |
| GET / PATCH | `/api/veiculos/:id` | Consultar / editar |
| GET / POST | `/api/utilizacoes` | Histórico (`?veiculo=&colaborador=&de=&ate=&situacao=aberta\|encerrada`) / registrar retirada |
| POST | `/api/utilizacoes/:id/devolucao` | Registrar devolução |

Erros retornam `{ "erro": "mensagem em português", "campo": "..." }` com o status HTTP adequado (400, 404, 409).

## Segurança

- **Nenhuma credencial no código.** `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` vêm de variáveis de ambiente (`.env.local` local, ignorado pelo git; painel da Vercel em produção).
- O navegador **nunca** acessa o banco diretamente — só as rotas de API no servidor. A chave não tem prefixo `NEXT_PUBLIC_`, então nunca vai para o bundle do cliente.
- RLS ligado em todas as tabelas sem políticas públicas: a chave pública do Supabase não lê nem grava nada.
- Autenticação de usuários não foi implementada por estar fora do escopo pedido.

## Estrutura

```
src/
  app/                 telas (uma pasta por aba) e rotas de API (app/api)
  components/          componentes de interface reutilizáveis
  lib/
    frota.ts           camada de serviço (única porta de acesso aos dados)
    schemas.ts         validação de entrada (zod)
    erros.ts           tradução de erros do banco para mensagens amigáveis
    placa.ts, format.ts, tipos.ts, supabase.ts, api.ts
supabase/
  migrations/001_schema.sql   tabelas, regras, funções e RLS
  seed.sql                    dados fictícios
tests/                        testes unitários e de integração
docs/superpowers/specs/       documento de design
```

## Como rodar localmente

```bash
npm install
cp .env.example .env.local     # preencha SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY
# No SQL Editor do Supabase, rode em ordem os arquivos de supabase/migrations/ e depois supabase/seed.sql
npm run dev                    # http://localhost:3000
```

## Testes

```bash
npm test
```

- **Unitários:** normalização/validação de placa e dos dados de veículo.
- **Integração (Supabase real):** retirada muda status para *em uso* e atualiza a km; devolução volta para *disponível*, atualiza a km e calcula a km percorrida; bloqueio de retirada de veículo em uso; km de saída/retorno inválidas; devolução duplicada; placa duplicada; km não pode diminuir na edição; dashboard reflete as operações. Usam placas `TST…` e limpam os dados ao final.

## Como a IA foi usada

O projeto foi desenvolvido com o **Claude Code** (Anthropic) como par de programação:

1. **Levantamento de requisitos** — a IA reformulou o enunciado, apontou bloqueios (acessos a GitHub, Vercel e Supabase) e perguntou o que mudaria o sistema (perfis de usuário, prazo, login).
2. **Escolha de abordagem** — comparou 3 arquiteturas (Next.js + Supabase, FastAPI + HTML, SPA direto no Supabase) com prós e contras; a escolha final foi humana.
3. **Design revisado** — o documento em `docs/superpowers/specs/` foi revisado por um segundo agente que levantou lacunas (regras de data, onde rodar os testes), resolvidas antes de codar.
4. **Implementação e testes** — código, SQL e testes gerados pela IA e verificados com build, testes automatizados e navegação real no sistema (browser automatizado).
