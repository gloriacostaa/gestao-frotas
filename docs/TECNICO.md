# Documentação técnica — Gestão de Frotas

Para quem vai manter, avaliar ou integrar o sistema. O guia de uso está em [MANUAL.md](MANUAL.md).

## Sumário

1. [Visão geral e decisões](#1-visão-geral-e-decisões)
2. [Arquitetura](#2-arquitetura)
3. [Banco de dados](#3-banco-de-dados)
4. [Regras de negócio](#4-regras-de-negócio)
5. [API REST](#5-api-rest)
6. [Front-end](#6-front-end)
7. [Segurança](#7-segurança)
8. [Testes](#8-testes)
9. [Ambiente local, deploy e versões](#9-ambiente-local-deploy-e-versões)
10. [Limitações conhecidas e próximos passos](#10-limitações-conhecidas-e-próximos-passos)

---

## 1. Visão geral e decisões

| Decisão | Escolha | Por quê |
|---|---|---|
| Stack | **Next.js 15 (App Router) + TypeScript** | Front-end e back-end no mesmo projeto; deploy nativo na Vercel. |
| Banco | **Supabase (Postgres)** | Exigência do enunciado; Postgres permite garantir regras com constraints e transações. |
| Onde ficam as regras | **No banco** (constraints + funções SQL) | Valem para qualquer cliente (tela, API, outra linguagem) e resistem a requisições simultâneas. A API e a tela validam antes só para dar mensagens melhores. |
| Acesso ao banco | **Só pelo servidor**, com a chave secreta em variável de ambiente | O navegador nunca recebe credenciais. |
| Autenticação | **Não implementada** | O enunciado dispensa (“não é necessário desenvolver autenticação”). |
| Validação | **zod** | Mesmo esquema serve à API e aos testes. |
| Estilo | **Tailwind CSS** | Interface responsiva sem CSS espalhado. |

Alternativas avaliadas e descartadas: FastAPI + HTML puro (mais atrito para deploy na Vercel) e SPA acessando o Supabase direto (ficaria sem back-end próprio, que o enunciado pede). O registro completo está em [`superpowers/specs/2026-12-03-gestao-frotas-design.md`](superpowers/specs/2026-12-03-gestao-frotas-design.md).

---

## 2. Arquitetura

```mermaid
flowchart LR
  subgraph Navegador
    UI["Telas React<br/>(Dashboard, Veículos,<br/>Utilizações, Histórico)"]
  end
  subgraph Vercel["Vercel (Next.js)"]
    API["Rotas de API<br/>/api/*"]
    SVC["Camada de serviço<br/>src/lib/frota.ts"]
    VAL["Validação (zod)<br/>+ tradução de erros"]
  end
  subgraph Supabase
    DB[("Postgres<br/>tabelas + constraints")]
    FN["Funções SQL<br/>registrar_saida<br/>registrar_devolucao<br/>dashboard_resumo"]
  end
  UI -- "fetch JSON" --> API
  API --> VAL --> SVC
  SVC -- "supabase-js<br/>(chave secreta, só no servidor)" --> DB
  SVC --> FN --> DB
```

### Fluxo de uma retirada

```mermaid
sequenceDiagram
  participant U as Usuário
  participant T as Tela
  participant A as POST /api/utilizacoes
  participant F as registrar_saida()
  participant DB as Postgres
  U->>T: preenche colaborador, data, km
  T->>T: valida (km ≥ atual)
  T->>A: JSON
  A->>A: valida com zod
  A->>F: RPC
  F->>DB: SELECT ... FOR UPDATE (trava o veículo)
  F->>F: em uso? km menor? data futura?
  F->>DB: INSERT utilização + UPDATE veículo (status, km)
  F-->>A: utilização criada
  A-->>T: 201 / ou {erro, campo}
  T-->>U: toast de sucesso / erro no campo
```

### Estrutura de pastas

```
src/
  app/
    page.tsx                  Dashboard
    veiculos/page.tsx         Lista, cadastro, edição, ações de retirada/devolução
    utilizacoes/page.tsx      Retirada e devoluções em andamento
    historico/page.tsx        Histórico com filtros
    api/                      Rotas REST (finas: delegam para src/lib/frota.ts)
  components/
    ui.tsx                    Botão, campos, modal, estados vazio/carregando
    CampoSugestao.tsx         Combobox genérico (sugestões, teclado, acessível)
    CampoMarca.tsx            Marca (lista fechada) e Modelo (sugestões por marca)
    FormRetirada.tsx          Formulário de retirada (usado em 2 telas)
    ModalDevolucao.tsx        Devolução com prévia de km e alerta de km alta
    Abas.tsx, StatusBadge.tsx
  lib/
    frota.ts                  Camada de serviço — única porta de acesso aos dados
    schemas.ts                Esquemas zod
    erros.ts                  Tradução de erros do banco → mensagens em português
    marcas.ts                 Lista de marcas/modelos e busca sem acento
    nome.ts                   Padronização do nome do colaborador
    placa.ts, format.ts, tipos.ts, supabase.ts, api.ts
supabase/
  migrations/                 001_schema.sql, 002_grants_service_role.sql,
                              003_padroniza_colaborador.sql, 004_tipo_combustivel.sql
  seed.sql                    Dados fictícios
tests/                        Vitest (unitários + integração)
docs/                         Esta documentação, manual e design
```

---

## 3. Banco de dados

```mermaid
erDiagram
  VEICULOS ||--o{ UTILIZACOES : "tem"
  VEICULOS {
    uuid id PK
    text placa UK "AAA9999 ou AAA9A99, normalizada"
    text marca
    text modelo
    int km_atual "≥ 0"
    text status "disponivel | em_uso"
    text combustivel "flex | gasolina | etanol | diesel | eletrico | hibrido | gnv"
    timestamptz created_at
    timestamptz updated_at
  }
  UTILIZACOES {
    uuid id PK
    uuid veiculo_id FK
    text colaborador
    timestamptz data_saida
    int km_saida
    timestamptz data_retorno "null = em andamento"
    int km_retorno
    int km_percorrido "gerada: km_retorno - km_saida"
  }
```

Garantias no próprio schema (`supabase/migrations/001_schema.sql`):

| Garantia | Como |
|---|---|
| Placa única | `unique (placa)` + placa sempre normalizada antes de gravar |
| Formato de placa | `check (placa ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$')` |
| Km de retorno ≥ saída | `check (km_retorno is null or km_retorno >= km_saida)` |
| Uma utilização aberta por veículo | índice único parcial `where data_retorno is null` |
| Km percorrida sempre correta | coluna gerada `km_percorrido` |
| Retorno completo | `check ((data_retorno is null) = (km_retorno is null))` |

---

## 4. Regras de negócio

Implementadas em funções PL/pgSQL transacionais:

**`registrar_saida(veiculo_id, colaborador, data_saida, km_saida)`**
1. Trava a linha do veículo (`FOR UPDATE`) — duas retiradas simultâneas não passam.
2. Recusa se o veículo está `em_uso` → `FROTA_VEICULO_EM_USO`.
3. Recusa se `km_saida < km_atual` → `FROTA_KM_SAIDA_MENOR_QUE_ATUAL`.
4. Recusa data no futuro ou anterior à última devolução do veículo.
5. Insere a utilização e atualiza o veículo: `status = em_uso`, `km_atual = km_saida`.

**`registrar_devolucao(utilizacao_id, km_retorno, data_retorno)`**
1. Recusa se já devolvida → `FROTA_JA_DEVOLVIDO`.
2. Recusa se `km_retorno < km_saida` ou data inválida.
3. Fecha a utilização e atualiza o veículo: `status = disponivel`, `km_atual = km_retorno`.

**Trigger de edição de veículo:** a km só aumenta e não muda com o veículo em uso; o status só muda junto com as funções acima.

**Nome do colaborador** (`formatar_nome` + gatilho, migração `003`): todo nome é gravado padronizado — primeira letra de cada palavra maiúscula, partículas (*da, de, do, das, dos, e*) minúsculas: `"ana  beatriz DA souza"` → `"Ana Beatriz da Souza"`. A mesma regra existe em `src/lib/nome.ts`, usada pela tela (maiúscula já enquanto digita) e pela API.

**`dashboard_resumo()`**: total, disponíveis, em uso e soma de `km_percorrido` das utilizações encerradas.

Os erros são lançados com códigos `FROTA_*` e traduzidos em `src/lib/erros.ts` para mensagens em português, com o campo do formulário que deve receber o erro.

**Regras só de interface** (não bloqueiam a API): alerta de confirmação quando a devolução passa de 1.000 km (`KM_ALERTA` em `ModalDevolucao.tsx`). A **lista fechada de marcas** vale também na API (zod).

---

## 5. API REST

Base: `https://gestao-frotas-steel.vercel.app/api`. Corpo e respostas em JSON — consumível por qualquer linguagem.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/dashboard` | `{ total, disponiveis, em_uso, km_total }` |
| GET | `/veiculos?busca=&status=&combustivel=` | Lista (busca em placa/marca/modelo; `status` = `disponivel` \| `em_uso`; `combustivel` = `flex` \| `gasolina` \| `etanol` \| `diesel` \| `eletrico` \| `hibrido` \| `gnv`) |
| POST | `/veiculos` | Cadastra `{ placa, marca, modelo, km_atual, combustivel }` |
| GET | `/veiculos/:id` | Consulta um veículo |
| PATCH | `/veiculos/:id` | Edita (campos parciais; status não é editável) |
| GET | `/utilizacoes?veiculo=&colaborador=&de=&ate=&situacao=` | Histórico (`situacao` = `aberta` \| `encerrada`; datas ISO) |
| POST | `/utilizacoes` | Retirada `{ veiculo_id, colaborador, data_saida, km_saida }` |
| POST | `/utilizacoes/:id/devolucao` | Devolução `{ km_retorno, data_retorno }` |

Erros: `{ "erro": "mensagem", "campo": "nome_do_campo" }` com `400` (validação), `404` (não encontrado) ou `409` (conflito: placa duplicada, veículo em uso, já devolvido).

Exemplos:

```bash
# Cadastrar
curl -X POST $BASE/veiculos -H "Content-Type: application/json" \
  -d '{"placa":"XYZ-9A87","marca":"fiat","modelo":"Strada","km_atual":1200}'
# → 201 {"placa":"XYZ9A87","marca":"Fiat",...,"status":"disponivel"}

# Retirar
curl -X POST $BASE/utilizacoes -H "Content-Type: application/json" \
  -d '{"veiculo_id":"<id>","colaborador":"Ana","data_saida":"2026-12-03T12:00:00Z","km_saida":1200}'

# Retirar de novo o mesmo veículo
# → 409 {"erro":"Este veículo já está em utilização. Registre a devolução antes de uma nova retirada.","campo":"veiculo_id"}
```

---

## 6. Front-end

- Cada aba é uma rota do App Router; a navegação é o componente `Abas`.
- As telas buscam dados da API (`src/lib/api.ts`), que transforma `{erro, campo}` em exceção: o erro aparece **no campo** certo quando há `campo`, senão em um *toast*.
- Validação dupla: a tela valida antes de enviar (resposta imediata) e a API/banco validam de novo (garantia).
- Retirada e devolução são componentes únicos (`FormRetirada`, `ModalDevolucao`) usados tanto na aba Utilizações quanto na lista de Veículos.
- `CampoSugestao` é um combobox acessível (`role="combobox"`/`listbox`, setas, Enter, Esc), reaproveitado por marca (lista fechada, corrige grafia) e modelo (sugestão livre).
- Formatação pt-BR (`12.345 km`, `03/12/2026 14:30`, placa `ABC-1D23`), estados de carregamento e vazio, botões desabilitados durante o envio (evita clique duplo).

---

## 7. Segurança

- **Nenhuma credencial no código.** `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` vêm de variáveis de ambiente: `.env.local` (ignorado pelo git) e o painel da Vercel. Modelo em `.env.example`.
- A chave não tem prefixo `NEXT_PUBLIC_`, portanto **nunca entra no JavaScript enviado ao navegador**.
- **RLS ligado** nas tabelas, sem políticas para `anon`/`authenticated`, e `revoke` explícito — a chave pública do Supabase não lê nem grava nada. Só o papel do servidor tem `grant` (migração `002`).
- Entradas validadas com zod; buscas sanitizadas antes de montar filtros.

---

## 8. Testes

```bash
npm test
```

**26 testes** (Vitest):

| Arquivo | Tipo | O que cobre |
|---|---|---|
| `tests/placa.test.ts` | unitário | Normalização e formatos de placa; validação do cadastro |
| `tests/marcas.test.ts` | unitário | Sugestão de marcas/modelos, grafia oficial, marca inválida recusada |
| `tests/nome.test.ts` | unitário | Nome do colaborador padronizado (maiúsculas, partículas, acentos) |
| `tests/frota.integracao.test.ts` | integração (Supabase real) | Retirada: status **disponível → em uso** e km atualizada · Devolução: **em uso → disponível**, km atualizada, km percorrida calculada · Retirada de veículo em uso recusada · Km de saída/retorno inválidas · Devolução duplicada · **Placa duplicada** (inclusive com hífen/minúsculas) · Km não diminui na edição · Nome do colaborador padronizado pelo próprio banco · Cadastro e filtro por tipo de combustível · Dashboard reflete as operações |

Os testes de integração usam as mesmas funções da API, placas com prefixo `TST` e limpam os dados antes e depois. Sem credenciais no ambiente, são pulados.

Além disso, o fluxo completo foi testado pela interface em produção com navegador automatizado (cadastro → retirada → status “Em uso” → devolução → km e histórico atualizados).

> **Problema real encontrado pelos testes:** no projeto Supabase novo, a chave do servidor não tinha permissão nas tabelas (`permission denied for table veiculos`). Corrigido com `002_grants_service_role.sql`.

---

## 9. Ambiente local, deploy e versões

### Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY
npm run dev                  # http://localhost:3000
```

### Banco

No SQL Editor do Supabase, rode em ordem os arquivos de `supabase/migrations/` e depois `supabase/seed.sql`. As migrações podem ser reexecutadas sem erro.

### Deploy

A Vercel está ligada ao repositório: **cada push na `main` publica automaticamente**. As variáveis de ambiente ficam em *Project Settings → Environment Variables*.

### Versões

| Tag | Conteúdo |
|---|---|
| `v1.0` | Entrega inicial: requisitos mínimos, regras no banco, testes, deploy. |
| `v1.1` | UX: marca com lista e sugestões, modelos por marca, Retirar/Devolver na lista, alerta de km alta. |
| `v1.2` | Nome do colaborador padronizado (tela, API e banco); documentação com telas. |

Para voltar a uma versão: `git checkout v1.0` (local) ou, na Vercel, *Deployments → … → Promote to Production* no deploy desejado.

---

## 10. Limitações conhecidas e próximos passos

- Sem autenticação/perfis (fora do escopo pedido). Com login, o próximo passo seria trocar a chave do servidor por sessão do usuário + políticas RLS.
- Histórico sem paginação — suficiente para o volume atual.
- Colaborador é texto livre (já padronizado em maiúsculas); sugerir nomes já usados evitaria variações como “João” × “João Silva”.
- Máscara automática na placa durante a digitação.
- Listas de marcas/modelos estão no código; poderiam virar tabela no banco.
