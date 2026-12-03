# Manual do usuário — Gestão de Frotas

Sistema para cadastrar os veículos da empresa e registrar quem retirou cada um, quando e com quantos quilômetros.

**Acesse:** https://gestao-frotas-steel.vercel.app — não precisa de login.

> Os dados do sistema são fictícios.

## Sumário

1. [Visão geral das abas](#1-visão-geral-das-abas)
2. [Dashboard](#2-dashboard)
3. [Veículos — cadastrar, consultar e editar](#3-veículos)
4. [Retirada de um veículo](#4-retirada-de-um-veículo)
5. [Devolução de um veículo](#5-devolução-de-um-veículo)
6. [Histórico](#6-histórico)
7. [Regras que o sistema garante](#7-regras-que-o-sistema-garante)
8. [Mensagens de erro e o que fazer](#8-mensagens-de-erro-e-o-que-fazer)
9. [Uso no celular](#9-uso-no-celular)

---

## 1. Visão geral das abas

O menu no topo tem quatro abas:

| Aba | Para que serve |
|---|---|
| **Dashboard** | Ver a situação da frota agora. |
| **Veículos** | Cadastrar, buscar e editar veículos — e retirar/devolver direto da lista. |
| **Utilizações** | Registrar retiradas e devoluções. |
| **Histórico** | Consultar todas as utilizações já registradas. |

O fluxo do dia a dia é: **cadastrar o veículo uma vez → retirar → devolver**. O status e a quilometragem do veículo são atualizados sozinhos.

---

## 2. Dashboard

![Dashboard](img/01-dashboard.png)

Mostra quatro indicadores:

- **Total de veículos** cadastrados.
- **Disponíveis** — prontos para retirada.
- **Em utilização** — estão com algum colaborador.
- **Km percorridos** — soma dos km rodados em todas as utilizações já devolvidas.

Abaixo, a lista **Em uso agora** mostra quem está com cada veículo e desde quando. O link *Registrar retirada ou devolução* leva à aba Utilizações.

---

## 3. Veículos

![Lista de veículos](img/02-veiculos.png)

### Consultar

- Digite no campo **Buscar** parte da placa, da marca ou do modelo — a lista filtra enquanto você digita. A placa pode ser buscada com ou sem hífen.
- Use **Todos os status** para ver só os disponíveis ou só os em uso.
- Use **Todos os combustíveis** para filtrar pelo tipo de combustível (ex.: só os Diesel).

  ![Filtro por combustível](img/14-filtro-combustivel.png)

- Cada linha mostra placa, marca/modelo, km atual e status:
  - <span>🟢</span> **Disponível** — pode ser retirado (botão **Retirar**).
  - <span>🟠</span> **Em uso** — está com alguém (botão **Devolver**).

### Cadastrar um veículo

1. Clique em **+ Novo veículo**.
2. Preencha:
   - **Placa** — padrão antigo (`ABC-1234`) ou Mercosul (`ABC-1D23`). Pode digitar com ou sem hífen, em maiúsculas ou minúsculas.
   - **Marca** — comece a digitar e escolha na lista. Dá para usar o mouse ou as **setas ↑ ↓ + Enter**.

     ![Sugestões de marca](img/03-marca-sugestoes.png)

     Só são aceitas marcas da lista, para evitar nomes escritos de jeitos diferentes. Se digitar algo que não existe, o campo avisa:

     ![Marca inválida](img/04-marca-invalida.png)

     Não precisa se preocupar com acento ou maiúsculas: digitar `citroen` vira **Citroën** automaticamente.
   - **Modelo** — depois de escolher a marca, o campo sugere os modelos dela. Se o modelo não estiver na lista, pode digitar livremente.

     ![Sugestões de modelo](img/05-modelo-sugestoes.png)
   - **Tipo de combustível** — Flex, Gasolina, Etanol, Diesel, Elétrico, Híbrido ou GNV.
   - **Quilometragem atual** do veículo.
3. Clique em **Cadastrar**. Todo veículo novo começa como **Disponível**.

Se a placa já existir, o sistema não deixa cadastrar de novo:

![Placa duplicada](img/06-placa-duplicada.png)

### Editar um veículo

Clique em **Editar** na linha do veículo. É possível alterar placa, marca, modelo e quilometragem, com duas restrições:

- O **status não é editável**: ele muda sozinho com as retiradas e devoluções.
- A **quilometragem só pode aumentar**, e só com o veículo disponível (com ele em uso, a km é atualizada na devolução).

---

## 4. Retirada de um veículo

Há dois caminhos — use o que for mais prático.

### Pela lista de veículos (mais rápido)

Clique em **Retirar** na linha do veículo disponível:

![Retirada pela lista](img/07-retirada-pela-lista.png)

### Pela aba Utilizações

![Aba Utilizações](img/08-utilizacoes.png)

No bloco **Registrar retirada**, escolha o veículo — só aparecem os **disponíveis**.

### Preenchendo a retirada

- **Colaborador** — nome de quem vai usar o veículo. A primeira letra de cada nome fica maiúscula sozinha enquanto você digita, e ao sair do campo o nome é ajustado (`joão DA silva` → **João da Silva**).
- **Data e hora de saída** — já vem com o horário atual; ajuste se a saída foi antes.
- **Km de saída** — já vem preenchida com a km atual do veículo. Só pode ser **igual ou maior** que ela.

Clique em **Registrar retirada**. O veículo passa a **Em uso** e aparece em *Em andamento*.

---

## 5. Devolução de um veículo

Clique em **Devolver** na lista de veículos, ou em **Registrar devolução** na aba Utilizações.

![Devolução](img/09-devolucao.png)

1. Informe a **Km de retorno** (o que marca o hodômetro). O sistema mostra na hora a **km percorrida**.
2. Ajuste a **data e hora de retorno**, se necessário.
3. Clique em **Confirmar devolução**.

O veículo volta a **Disponível** e sua quilometragem passa a ser a de retorno.

### Aviso de quilometragem alta

Se a km percorrida passar de **1.000 km**, o sistema pede confirmação — normalmente é um zero a mais digitado por engano:

![Alerta de km alta](img/10-alerta-km-alta.png)

- **Corrigir** volta para o campo.
- **Confirmar mesmo assim** registra o valor (para viagens longas de verdade).

---

## 6. Histórico

![Histórico](img/11-historico.png)

Lista todas as utilizações, da mais recente para a mais antiga, com saída, retorno, km percorrida e situação (**Em andamento** ou **Encerrada**).

Filtros disponíveis: **veículo**, **colaborador**, **período** (data de saída de/até) e **situação**. O rodapé mostra quantas utilizações foram encontradas e o **total de km** do filtro — útil, por exemplo, para saber quanto um colaborador rodou no mês.

---

## 7. Regras que o sistema garante

Essas regras valem sempre — pela tela e também para qualquer sistema que use a API:

| Regra | Exemplo |
|---|---|
| Placa não se repete | `abc-1d23` e `ABC1D23` são a mesma placa. |
| Não retira veículo em uso | Precisa devolver antes de uma nova retirada. Vale até para dois cliques ao mesmo tempo. |
| Km de saída ≥ km atual | Veículo com 42.000 km não pode sair com 41.900 km. |
| Km de retorno ≥ km de saída | Saiu com 42.000 km, não pode voltar com 41.990 km. |
| Status automático | Retirada → **Em uso**; devolução → **Disponível**. |
| Km automática | O veículo assume a km de saída na retirada e a de retorno na devolução. |
| Datas coerentes | Não aceita data no futuro, devolução antes da saída, nem retirada antes da última devolução daquele veículo. |
| Marca padronizada | Só marcas da lista, sempre com a mesma grafia. |
| Nome padronizado | `ana` é gravado como **Ana**; `maria DOS santos` como **Maria dos Santos**. |

---

## 8. Mensagens de erro e o que fazer

| Mensagem | O que significa | O que fazer |
|---|---|---|
| *Já existe um veículo cadastrado com esta placa.* | A placa já está no sistema. | Busque a placa na lista e edite o veículo existente. |
| *Placa inválida. Use o formato ABC1234 ou ABC1D23.* | Formato de placa não reconhecido. | Confira letras e números. |
| *Escolha uma marca da lista.* | A marca digitada não está na lista. | Digite as primeiras letras e escolha uma opção. |
| *Este veículo já está em utilização.* | Alguém já retirou o veículo. | Registre a devolução antes. |
| *Não pode ser menor que a km atual (…)* | Km de saída menor que a do veículo. | Confira o hodômetro. |
| *Não pode ser menor que a km de saída (…)* | Km de retorno menor que a de saída. | Confira o hodômetro. |
| *A quilometragem não pode ser reduzida.* | Tentativa de diminuir a km na edição. | A km só aumenta; confira o valor. |
| *A data não pode estar no futuro.* | Data/hora depois de agora. | Ajuste a data. |

---

## 9. Uso no celular

O sistema se adapta à tela do celular — os indicadores ficam em duas colunas e as tabelas podem ser roladas para o lado.

<img src="img/12-celular-dashboard.png" alt="Dashboard no celular" width="300">
