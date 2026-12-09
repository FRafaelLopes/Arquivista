# Arquivista — Especificação do MVP

> Chat que responde perguntas sobre PDFs enviados, sempre citando documento e página. Roda local e com custo zero: as respostas vêm do plano gratuito do Groq e os embeddings são gerados no próprio computador.

---

## Como usar este arquivo

Coloque este arquivo na raiz do repositório `arquivista/`. Ele é a fonte de verdade do projeto.

**Instruções para assistentes de IA no VS Code (Copilot, Claude, Cursor etc.):**

- Siga esta spec. Não adicione bibliotecas, serviços ou funcionalidades fora dela sem perguntar.
- Trabalhe uma etapa do Roadmap por vez, na ordem.
- Cada mudança deve caber em um commit no padrão Conventional Commits descrito abaixo.
- O desenvolvedor está aprendendo: explique em poucas linhas o que cada arquivo novo faz.
- Restrições obrigatórias: **sem Docker**, **sem APIs pagas**, **custo zero**. A única API externa permitida é o Groq, no plano gratuito (seção 5).

---

## 1. Visão geral

- **Problema:** achar uma informação específica em PDFs longos (editais, leis, manuais) toma tempo, e chatbots comuns inventam respostas sem fonte.
- **Objetivo:** projeto de portfólio no GitHub que mostre RAG (Retrieval-Augmented Generation) de ponta a ponta, com código limpo e commits no padrão Conventional Commits.
- **Público:** recrutadores e devs que visitam o repositório; e o próprio autor, como ferramenta de estudo.
- **Repositório:** `arquivista`

---

## 2. Restrições

| Restrição                   | Como a spec atende                                                               |
| --------------------------- | -------------------------------------------------------------------------------- |
| Custo zero                  | Respostas pelo plano gratuito do Groq; embeddings locais; banco gratuito no Neon |
| Sem Docker                  | Nada para instalar além de Node.js e pnpm; banco na nuvem, sem servidor local    |
| Nível técnico em construção | Uma única aplicação Next.js (front e back juntos), escopo pequeno, etapas curtas |
| Commits padronizados        | Conventional Commits verificados automaticamente por commitlint + husky          |

**Máquina mínima:** 8 GB de RAM e cerca de 400 MB livres em disco para o modelo de embeddings, que é baixado automaticamente no primeiro uso. GPU não é necessária.

**Consequência:** o projeto roda local. A demonstração no GitHub será um tutorial de uso passo a passo no README, em vez de um link público.

### O que instalar

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- Git

### Contas gratuitas

- **GitHub:** repositório, Actions (CI), issues
- **Neon:** Postgres com pgvector (rodar `CREATE EXTENSION vector;` no SQL Editor). Usar uma branch `dev` para desenvolvimento e a `main` para dados finais.
- **Groq:** chave gratuita em https://console.groq.com, sem cartão. Vai no `.env` como `GROQ_API_KEY`.

---

## 3. Escopo do MVP

**Entra no MVP**

- Enviar PDFs com texto (até 20 MB cada)
- Listar e excluir documentos enviados
- Perguntar sobre todos os documentos ou sobre um só
- Resposta em streaming (aparece enquanto é gerada), com citação de documento e página
- Responder "não encontrei nos documentos" quando não houver trecho relevante
- Conversas salvas no banco, que podem ser reabertas e excluídas (etapa 8, depois do MVP)
- OCR de páginas escaneadas e perguntas de acompanhamento (etapa 9, depois do MVP)

**Fica de fora (melhorias futuras)**

- Login e múltiplos usuários
- Outros formatos: DOCX, TXT, páginas web
- Deploy online
- Modo 100% offline, com respostas geradas por um modelo local (por exemplo, Ollama)

---

## 4. Requisitos e critérios de aceite

Um requisito só está pronto quando o critério de aceite dele passa.

| ID    | Requisito                  | Critério de aceite                                                                                           |
| ----- | -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| RF01  | Enviar PDF                 | Arquivo .pdf de até 20 MB aparece na lista como "processando" e depois como "pronto"                         |
| RF02  | Rejeitar arquivo inválido  | Arquivo que não é PDF, ou maior que 20 MB, mostra mensagem de erro e não é salvo                             |
| RF03  | PDF escaneado              | Páginas sem texto passam por OCR; se nem o OCR achar texto, o status fica "erro" com "PDF sem texto legível" |
| RF04  | Listar documentos          | Lista mostra nome, número de páginas, status e data de envio                                                 |
| RF05  | Excluir documento          | Documento e todos os seus trechos somem do banco e da lista                                                  |
| RF06  | Perguntar                  | Resposta começa a aparecer em até 30 s num PC sem GPU                                                        |
| RF07  | Citar fonte                | Toda resposta lista os trechos usados no formato "nome.pdf, p. 12"                                           |
| RF08  | Filtrar por documento      | Com um documento selecionado, só trechos dele são usados                                                     |
| RF09  | Sem resposta               | Pergunta fora do conteúdo dos PDFs recebe "Não encontrei isso nos documentos enviados"                       |
| RF10  | Salvar conversas           | Depois de recarregar a página, a conversa aparece na lista e abre com perguntas, respostas e fontes          |
| RF11  | Excluir conversa           | A conversa e as mensagens dela somem do banco e da lista                                                     |
| RF12  | Pergunta de acompanhamento | Na mesma conversa, "e onde vai ser?" é respondida a partir das perguntas anteriores                          |
| RNF05 | Iniciar fácil              | `pnpm iniciar` (ou dois cliques em `iniciar.cmd`) confere o `.env`, atualiza o banco e abre o app            |
| RNF01 | Qualidade de código        | `pnpm lint` e `pnpm test` passam no GitHub Actions a cada push                                               |
| RNF02 | Commits                    | Commit fora do padrão Conventional Commits é bloqueado localmente                                            |
| RNF03 | Configuração               | Chave e modelo do Groq, URL do banco e ajustes da busca ficam no `.env`; existe um `.env.example`            |
| RNF04 | Configuração inválida      | Com uma variável obrigatória faltando, a aplicação para com uma mensagem dizendo qual é                      |

---

## 5. Stack e arquitetura

Uma aplicação Next.js faz tudo: mostra as telas, recebe os PDFs, gera os embeddings e conversa com o Groq e com o banco.

```
┌────────────── Seu computador ──────────────┐
│                                            │
│  ┌──────────────┐  HTTP  ┌───────────────┐ │  HTTPS  ┌──────────────────┐
│  │  Navegador   │ ─────► │    Next.js    │ ──────► │   Groq (nuvem)   │
│  │ Envio de PDF │        │ Rotas app/api │         │ gera as respostas│
│  │ Chat c/ fonte│        │ + embeddings  │         └──────────────────┘
│  └──────────────┘        └───────┬───────┘ │
│                                  │         │
└──────────────────────────────────┼─────────┘
                                   │ Prisma e SQL
                        ┌──────────▼───────────┐
                        │ Neon Postgres (nuvem)│
                        │ Documentos e trechos │
                        │ Busca vetorial       │
                        └──────────────────────┘
```

O navegador só fala com o Next.js. O Next.js gera os vetores no próprio servidor, guarda tudo no Neon e chama o Groq só para escrever a resposta.

**Embeddings locais:** o modelo EmbeddingGemma (`onnx-community/embeddinggemma-300m-ONNX`, multilíngue) roda dentro do Next.js com a biblioteca `@huggingface/transformers`. Na primeira vez, ele é baixado automaticamente (cerca de 300 MB) e fica guardado em cache. Não há nada para instalar à parte. O modelo fica fixo no código (`lib/ai/embeddings.ts`), não no `.env`: trocar de modelo exige reprocessar todos os PDFs.

**Aquecimento:** carregar o modelo (~5 s) e acordar o banco do Neon, que dorme quando fica parado (~2-3 s), deixava a primeira pergunta lenta. Por isso `instrumentation.ts` chama `lib/warmup.ts` assim que o servidor sobe: os dois são preparados em segundo plano, sem atrasar a abertura, e o `next build` pula essa etapa. Medido: a primeira pergunta caiu de ~9 s para ~2 s até o início da resposta.

> Por que EmbeddingGemma: em testes com perguntas em português, o `nomic-embed-text-v1.5` (treinado sobretudo em inglês) deu nota maior a perguntas sem relação do que à pergunta certa. O EmbeddingGemma acertou 5 de 5 e separou bem perguntas relevantes (similaridade ≥ 0,48) de irrelevantes (≤ 0,23), com a mesma velocidade.

**Respostas pelo Groq:** o Groq é um serviço em nuvem com plano gratuito e API compatível com a da OpenAI. A chamada é feita com `fetch`, sem biblioteca extra.

- Os trechos dos PDFs usados em cada pergunta são enviados para o Groq. Não use com documentos sigilosos.
- Sem login, o servidor escuta só em `127.0.0.1` (`next dev -H 127.0.0.1`): outros aparelhos da rede local ou de uma VPN não acessam os documentos. O padrão do Next.js (`0.0.0.0`) abriria o app para a rede inteira.
- O plano gratuito tem limite de requisições; ao estourar, o Groq responde `429` e a rota de chat repassa a mensagem de erro.

| Camada         | Ferramenta                                              |
| -------------- | ------------------------------------------------------- |
| Framework      | Next.js (App Router) + TypeScript                       |
| Interface      | Tailwind CSS (sem biblioteca de componentes)            |
| Banco          | Neon Postgres (plano gratuito) + pgvector               |
| ORM            | Prisma 7 + `@prisma/adapter-pg`                         |
| Respostas      | Groq (plano gratuito), modelo `openai/gpt-oss-120b`     |
| Embeddings     | `@huggingface/transformers` com EmbeddingGemma, local   |
| Leitura de PDF | unpdf; OCR local com `tesseract.js` e `@napi-rs/canvas` |
| Validação      | Zod                                                     |
| Testes         | Vitest                                                  |
| Qualidade      | ESLint + Prettier                                       |
| Commits        | commitlint + husky + release-please                     |
| Pacotes        | pnpm                                                    |
| CI             | GitHub Actions                                          |

---

## 6. Modelo de dados

Quatro tabelas: `Document` guarda o PDF enviado, `Chunk` guarda cada trecho de texto com o seu vetor (embedding), `Conversation` guarda cada conversa e `Message` guarda cada pergunta com a sua resposta.

```prisma
generator client {
  provider        = "prisma-client"
  output          = "../lib/generated/prisma"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  extensions = [vector]
}

enum DocumentStatus {
  PROCESSING
  READY
  ERROR
}

model Document {
  id           String         @id @default(cuid())
  name         String
  pageCount    Int            @default(0)
  status       DocumentStatus @default(PROCESSING)
  errorMessage String?
  createdAt    DateTime       @default(now())
  chunks       Chunk[]
}

model Chunk {
  id         String                      @id @default(cuid())
  documentId String
  document   Document                    @relation(fields: [documentId], references: [id], onDelete: Cascade)
  page       Int
  content    String
  embedding  Unsupported("vector(768)")?

  @@index([documentId])
}

model Conversation {
  id        String    @id @default(cuid())
  title     String
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  messages  Message[]

  @@index([updatedAt])
}

model Message {
  id             String       @id @default(cuid())
  conversationId String
  conversation   Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  question       String
  answer         String
  sources        Json
  scope          String?
  createdAt      DateTime     @default(now())

  @@index([conversationId, createdAt])
}
```

- **Prisma 7:** a URL do banco fica em `prisma.config.ts` (lida do `.env` com `dotenv`), não no schema. A conexão usa o adapter `@prisma/adapter-pg`, criado em `lib/db/client.ts`. O cliente é gerado em `lib/generated/prisma` pelo `pnpm install` (script `postinstall`) e não vai para o Git.
- Migrações: `pnpm db:migrate` aplica as pastas de `prisma/migrations/` no banco do `.env`.
- `vector(768)`: o EmbeddingGemma gera vetores de 768 números.
- `onDelete: Cascade`: apagar um documento apaga os trechos dele (RF05), e apagar uma conversa apaga as mensagens dela (RF11).
- `Message.sources` guarda uma cópia das fontes em JSON, no mesmo formato do `X-Sources`. Assim a citação continua aparecendo mesmo se o documento for excluído; só o trecho deixa de abrir. `scope` guarda o nome do documento filtrado, ou fica vazio quando a pergunta foi sobre todos.
- O título da conversa é a primeira pergunta, cortada em cerca de 60 caracteres.
- O Prisma não lê nem grava o tipo `vector` diretamente; essas operações usam `$executeRaw` e `$queryRaw`, isoladas em `lib/db/vector-store.ts`.
- Um índice HNSW no campo `embedding` é criado por migração SQL manual (o Prisma não aceita índice HNSW no schema). Se um `prisma migrate dev` futuro gerar `DROP INDEX "chunk_embedding_idx"`, remover essa linha antes de aplicar:
  ```sql
  CREATE INDEX chunk_embedding_idx ON "Chunk" USING hnsw (embedding vector_cosine_ops);
  ```

---

## 7. Fluxos

**Ingestão (ao enviar um PDF)**

1. Validar tipo e tamanho do arquivo (RF02).
2. Criar o `Document` com status `PROCESSING`.
3. Extrair o texto página por página com `unpdf`. Páginas com menos de 30 caracteres são desenhadas como imagem (`@napi-rs/canvas`, escala 2) e lidas com OCR pelo `tesseract.js` em português; fica o texto mais longo entre os dois. Sem texto nenhum, marcar `ERROR` (RF03).
   - O OCR roda no próprio computador, sem API. Os dados do português (~2,5 MB) são baixados no primeiro uso e ficam em `node_modules/.cache/tesseract`.
   - `tesseract.js` e `@napi-rs/canvas` ficam em `serverExternalPackages` no `next.config.ts`, porque usam threads e código nativo do Node.
4. Dividir cada página em trechos de cerca de 1.000 caracteres, com 200 de sobreposição.
5. Gerar o embedding de cada trecho com o EmbeddingGemma, no próprio servidor.
6. Salvar os trechos com página e vetor; marcar o documento como `READY`.

**Pergunta**

1. Numa conversa que já existe, carregar as 3 últimas perguntas e respostas. Se houver alguma, pedir ao Groq (sem streaming) que reescreva a pergunta de forma completa, para a busca (RF12). Exemplo: "e onde vai ser?" vira "Onde vai ser a vacinação contra a gripe?".
2. Gerar o embedding da pergunta (a reescrita, se houver) com o mesmo modelo.
3. Buscar no pgvector os 5 trechos mais parecidos (distância de cosseno, operador `<=>`), filtrando por documento se houver seleção (RF08).
4. Se nenhum trecho passar do limite de similaridade, responder "Não encontrei isso nos documentos enviados" sem chamar o LLM (RF09).
5. Montar o prompt: instruções + últimas perguntas e respostas da conversa (sem os [n] antigos) + trechos numerados [1] a [5] com nome e página + pergunta original.
6. Enviar ao Groq e transmitir a resposta em streaming.
7. Mostrar abaixo da resposta as fontes citadas (RF07).

**Regras do prompt**

- Responder só com base nos trechos fornecidos, em português.
- Indicar o número do trecho usado, por exemplo [2].
- Se os trechos não tiverem a resposta, dizer isso em vez de inventar.
- Usar a conversa anterior só para entender a pergunta; as informações vêm dos trechos.

### Variáveis de ambiente (`.env.example`)

```env
DATABASE_URL="postgresql://usuario:senha@host.neon.tech/arquivista?sslmode=require"
GROQ_API_KEY=""                # gratuita em https://console.groq.com
GROQ_MODEL="openai/gpt-oss-120b"
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
TOP_K=5
MIN_SIMILARITY=0.35
MAX_FILE_MB=20
```

Os valores de trecho, quantidade e limite de similaridade são pontos de partida; ajuste depois de testar com PDFs reais.

---

## 8. Rotas da API

Route Handlers do Next.js em `app/api/`. Toda entrada é validada com Zod.

| Método | Rota                      | Entrada                                           | Resposta                                                                                                     |
| ------ | ------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/documents`          | `multipart/form-data` com o campo `file`          | `201` com o documento criado; `400` se inválido                                                              |
| GET    | `/api/documents`          | —                                                 | `200` com a lista de documentos                                                                              |
| DELETE | `/api/documents/[id]`     | id na URL                                         | `204`; `404` se não existir                                                                                  |
| POST   | `/api/chat`               | JSON `{ question, documentId?, conversationId? }` | Texto em streaming; fontes em `X-Sources` e conversa em `X-Conversation-Id`; `404` se a conversa não existir |
| GET    | `/api/chunks/[id]`        | id do trecho na URL                               | `200` com o texto do trecho citado; `404` se não existir                                                     |
| GET    | `/api/conversations`      | —                                                 | `200` com a lista `[{ id, title, updatedAt }]`, da mais recente para a mais antiga                           |
| GET    | `/api/conversations/[id]` | id na URL                                         | `200` com `{ id, title, messages }`; `404` se não existir                                                    |
| DELETE | `/api/conversations/[id]` | id na URL                                         | `204`; `404` se não existir                                                                                  |

**Fontes (`X-Sources`):** lista JSON `[{ number, chunkId, documentId, documentName, page, citation }]`, codificada com `encodeURIComponent` porque cabeçalhos HTTP não aceitam acentos. A tela mostra só as fontes citadas na resposta ([1], [2]...) e, ao clicar numa delas, busca o trecho em `/api/chunks/[id]`.

**Conversas:** sem `conversationId`, o chat cria uma conversa nova, mas só depois que o Groq aceitou a pergunta, para não sobrar conversa vazia. O id vai no cabeçalho `X-Conversation-Id`, e a tela o envia nas perguntas seguintes. A mensagem é salva quando o streaming termina; se salvar falhar, a resposta continua aparecendo e o erro fica no log do servidor.

**Erros:** sempre no formato `{ "error": "mensagem em português" }`. Na rota de chat, falha de rede ou chave inválida do Groq responde `503` com "Groq indisponível", e limite estourado responde `429` com "Limite gratuito do Groq atingido, tente novamente em instantes".

---

## 9. Estrutura de pastas

```
arquivista/
├── app/
│   ├── page.tsx                     # tela principal: logo + área de trabalho
│   ├── icon.svg                     # ícone da aba (símbolo da logo)
│   └── api/
│       ├── documents/route.ts       # POST (enviar) e GET (listar)
│       ├── documents/[id]/route.ts  # DELETE (excluir)
│       ├── chat/route.ts            # POST (perguntar) com streaming
│       ├── chunks/[id]/route.ts     # GET (texto do trecho citado)
│       ├── conversations/route.ts   # GET (listar conversas)
│       └── conversations/[id]/route.ts # GET (abrir) e DELETE (excluir)
├── components/
│   ├── Workspace.tsx                # junta a coluna da esquerda e o chat
│   ├── documents/                   # UploadArea, DocumentList, types
│   └── chat/                        # ChatPanel, SourceList, ConversationList, ask (lê o streaming)
├── public/brand/                    # logo nas versões preta e branca
├── lib/
│   ├── config/
│   │   └── env.ts                   # lê e valida o .env com Zod
│   ├── db/
│   │   ├── client.ts                # instância do Prisma
│   │   └── vector-store.ts          # SQL do pgvector (salvar e buscar vetores)
│   ├── ai/
│   │   ├── embeddings.ts            # transforma texto em vetor, localmente
│   │   └── groq.ts                  # gera a resposta em streaming pelo Groq
│   ├── documents/
│   │   ├── pdf.ts                   # extração de texto por página
│   │   ├── ocr.ts                   # OCR das páginas escaneadas (tesseract.js)
│   │   ├── chunker.ts               # divisão em trechos
│   │   └── ingest.ts                # fluxo completo: PDF → trechos → banco
│   ├── chat/
│   │   ├── prompt.ts                # montagem do prompt com trechos numerados
│   │   ├── answer.ts                # fluxo completo: pergunta → busca → resposta
│   │   ├── followup.ts              # reescreve perguntas de acompanhamento
│   │   └── conversations.ts         # salvar, listar, abrir e excluir conversas
│   ├── warmup.ts                    # prepara modelo e banco ao iniciar o servidor
│   └── generated/prisma/            # cliente gerado pelo Prisma (fora do Git)
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── instrumentation.ts               # roda o aquecimento quando o servidor inicia
├── scripts/iniciar.mjs              # inicia tudo com um comando (pnpm iniciar)
├── iniciar.cmd                      # o mesmo, com dois cliques no Windows
├── tests/                           # chunker, prompt, validações, conversas
├── .github/workflows/ci.yml
├── .husky/commit-msg
├── commitlint.config.ts
├── .env.example
├── SPEC.md
└── README.md
```

---

## 10. Commits e fluxo de trabalho

Formato: `tipo(escopo): descrição no imperativo`, em português e com letra minúscula. O husky bloqueia commits fora do padrão.

| Tipo     | Quando usar                             | Exemplo                                           |
| -------- | --------------------------------------- | ------------------------------------------------- |
| feat     | Funcionalidade nova                     | `feat(chat): adiciona streaming da resposta`      |
| fix      | Correção de bug                         | `fix(pdf): ignora páginas sem texto`              |
| refactor | Muda o código sem mudar o comportamento | `refactor(db): isola queries vetoriais`           |
| test     | Testes                                  | `test(chunker): cobre sobreposição entre trechos` |
| docs     | Documentação                            | `docs(readme): adiciona tutorial de uso`          |
| chore    | Configuração e dependências             | `chore(deps): atualiza prisma`                    |
| ci       | GitHub Actions                          | `ci: roda lint e testes no push`                  |
| style    | Formatação, sem mudar lógica            | `style: aplica prettier`                          |

**Escopos permitidos:** `app`, `chat`, `docs-api`, `pdf`, `chunker`, `db`, `ai`, `llm`, `ui`, `deps`, `readme`, `spec`.

### Configuração do commitlint + husky

```bash
pnpm add -D @commitlint/cli @commitlint/config-conventional husky
pnpm exec husky init
echo 'pnpm exec commitlint --edit "$1"' > .husky/commit-msg
```

`commitlint.config.ts`:

```ts
import type { UserConfig } from '@commitlint/types';

const config: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'app',
        'chat',
        'docs-api',
        'pdf',
        'chunker',
        'db',
        'ai',
        'llm',
        'ui',
        'deps',
        'readme',
        'spec',
      ],
    ],
    'subject-case': [2, 'always', 'lower-case'],
  },
};

export default config;
```

**Fluxo de trabalho**

- Cada etapa do roadmap vira uma issue no GitHub.
- Uma branch por issue: `feat/12-upload-pdf`.
- Commits pequenos: um commit = uma mudança que dá pra explicar em uma frase.
- Pull request para a `main`, mesmo trabalhando sozinho; o CI precisa passar antes do merge.
- `release-please` gera o `CHANGELOG.md` e a versão (`v0.1.0`) a partir dos commits.

---

## 11. Roadmap

7 etapas para o MVP, cerca de 4 semanas com algumas horas por dia, e melhorias depois dele. Cada etapa termina com algo que funciona e pode ser testado.

**Etapa 1 — Base do projeto**

- [x] `chore: inicializa projeto next.js com typescript e pnpm`
- [x] `chore: configura eslint e prettier`
- [x] `chore: configura commitlint e husky`
- [x] `ci: roda lint no github actions`

**Etapa 2 — Banco de dados**

- [x] `chore(db): adiciona prisma e conexão com neon`
- [x] `feat(db): cria schema de documentos e trechos com pgvector`
- [x] `feat(db): cria índice hnsw para embeddings`

**Etapa 3 — Embeddings e respostas**

- [x] `feat(app): valida variáveis de ambiente com zod`
- [x] `feat(ai): gera embeddings localmente com transformers.js`
- [x] `feat(llm): gera respostas em streaming pelo groq`
- [x] `test(llm): cobre leitura do streaming do groq`

**Etapa 4 — Ingestão**

- [x] `feat(pdf): extrai texto por página`
- [x] `feat(chunker): divide páginas em trechos com sobreposição`
- [x] `test(chunker): cobre tamanho e sobreposição dos trechos`
- [x] `feat(docs-api): cria rotas de envio, listagem e exclusão`

**Etapa 5 — Pergunta e resposta**

- [x] `feat(db): implementa busca por similaridade`
- [x] `feat(chat): monta prompt com trechos numerados`
- [x] `feat(chat): responde em streaming com fontes`
- [x] `test(chat): cobre montagem do prompt e caso sem resultado`

**Etapa 6 — Interface**

- [x] `feat(ui): cria área de envio e lista de documentos`
- [x] `feat(ui): cria painel de chat com fontes clicáveis`
- [x] `feat(ui): adiciona filtro por documento`

**Etapa 7 — Publicação**

- [x] `ci: roda testes no github actions`
- [x] `docs(readme): descreve instalação, arquitetura e decisões`
- [x] `docs(readme): adiciona tutorial de uso`
- [x] `chore: configura release-please e publica v0.1.0`

**Etapa 8 — Conversas salvas**

- [x] `feat(db): cria tabelas de conversas e mensagens`
- [x] `feat(chat): salva as respostas e cria rotas de conversas`
- [x] `feat(ui): adiciona lista de conversas`
- [x] `feat(app): inicia o projeto com um comando só`

**Etapa 9 — OCR e perguntas de acompanhamento**

- [x] `feat(pdf): lê páginas escaneadas com ocr`
- [x] `feat(chat): entende perguntas de acompanhamento`

---

## 12. Decisões em aberto

- [ ] Nome **Arquivista** (alternativas: _Consulta_, _DocTalk_)
- [x] Uma única aplicação Next.js, com pastas organizadas por assunto
- [x] Respostas pelo Groq (plano gratuito); Ollama removido do projeto
- [x] Embeddings locais com `@huggingface/transformers` e EmbeddingGemma (multilíngue)
- [x] Interface só com Tailwind, sem shadcn/ui: menos arquivos e dependências para uma tela pequena
- [ ] Banco Neon gratuito, também em desenvolvimento
- [ ] Escopo do MVP, incluindo o que ficou de fora
- [ ] Commits em português
- [x] Demonstração por tutorial de uso no README, sem GIF e sem deploy online
- [x] Conversas salvas sem login: com um usuário só e sem hospedagem online, o login não protegeria nada. Fica para quando houver deploy
