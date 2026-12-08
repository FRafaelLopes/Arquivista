# Arquivista — Especificação do MVP

> Chat que responde perguntas sobre PDFs enviados, sempre citando documento e página. Roda local, com IA local e custo zero (respostas pelo Groq gratuito são opcionais).

---

## Como usar este arquivo

Coloque este arquivo na raiz do repositório `arquivista/`. Ele é a fonte de verdade do projeto.

**Instruções para assistentes de IA no VS Code (Copilot, Claude, Cursor etc.):**

- Siga esta spec. Não adicione bibliotecas, serviços ou funcionalidades fora dela sem perguntar.
- Trabalhe uma etapa do Roadmap por vez, na ordem.
- Cada mudança deve caber em um commit no padrão Conventional Commits descrito abaixo.
- O desenvolvedor está aprendendo: explique em poucas linhas o que cada arquivo novo faz.
- Restrições obrigatórias: **sem Docker**, **sem APIs pagas**, **custo zero**. A única API externa permitida é o Groq, no plano gratuito e opcional (seção 5).

---

## 1. Visão geral

- **Problema:** achar uma informação específica em PDFs longos (editais, leis, manuais) toma tempo, e chatbots comuns inventam respostas sem fonte.
- **Objetivo:** projeto de portfólio no GitHub que mostre RAG (Retrieval-Augmented Generation) de ponta a ponta, com código limpo e commits no padrão Conventional Commits.
- **Público:** recrutadores e devs que visitam o repositório; e o próprio autor, como ferramenta de estudo.
- **Repositório:** `arquivista`

---

## 2. Restrições

| Restrição                   | Como a spec atende                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| Custo zero                  | IA roda local com Ollama (Groq gratuito opcional); banco gratuito no Neon; nenhuma API paga |
| Sem Docker                  | Ollama instalado direto no sistema; banco na nuvem, sem servidor local                      |
| Nível técnico em construção | Uma única aplicação Next.js (front e back juntos), escopo pequeno, etapas curtas            |
| Commits padronizados        | Conventional Commits verificados automaticamente por commitlint + husky                     |

**Máquina mínima:** 8 GB de RAM (16 GB recomendado) e cerca de 4 GB livres em disco para os modelos. GPU não é obrigatória; sem ela as respostas só demoram mais.

**Consequência:** como o Ollama não roda em hospedagens gratuitas, o projeto é local. A demonstração no GitHub será um tutorial de uso passo a passo no README, em vez de um link público.

### O que instalar

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- Git
- Ollama (https://ollama.com), depois:
  ```bash
  ollama pull llama3.2:3b
  ollama pull nomic-embed-text
  ```

### Contas gratuitas

- **GitHub:** repositório, Actions (CI), issues
- **Neon:** Postgres com pgvector (rodar `CREATE EXTENSION vector;` no SQL Editor). Usar uma branch `dev` para desenvolvimento e a `main` para dados finais.
- **Groq (opcional):** chave gratuita em https://console.groq.com, sem cartão. Só é usada com `LLM_PROVIDER=groq`.

---

## 3. Escopo do MVP

**Entra no MVP**

- Enviar PDFs com texto (até 20 MB cada)
- Listar e excluir documentos enviados
- Perguntar sobre todos os documentos ou sobre um só
- Resposta em streaming (aparece enquanto é gerada), com citação de documento e página
- Responder "não encontrei nos documentos" quando não houver trecho relevante

**Fica de fora (melhorias futuras)**

- Login e múltiplos usuários
- PDFs escaneados (imagem), que exigiriam OCR
- Outros formatos: DOCX, TXT, páginas web
- Histórico de conversas salvo no banco
- Deploy online com IA funcionando

---

## 4. Requisitos e critérios de aceite

Um requisito só está pronto quando o critério de aceite dele passa.

| ID    | Requisito                 | Critério de aceite                                                                                 |
| ----- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| RF01  | Enviar PDF                | Arquivo .pdf de até 20 MB aparece na lista como "processando" e depois como "pronto"               |
| RF02  | Rejeitar arquivo inválido | Arquivo que não é PDF, ou maior que 20 MB, mostra mensagem de erro e não é salvo                   |
| RF03  | PDF sem texto             | PDF escaneado fica com status "erro" e a mensagem "PDF sem texto extraível"                        |
| RF04  | Listar documentos         | Lista mostra nome, número de páginas, status e data de envio                                       |
| RF05  | Excluir documento         | Documento e todos os seus trechos somem do banco e da lista                                        |
| RF06  | Perguntar                 | Resposta começa a aparecer em até 30 s num PC sem GPU                                              |
| RF07  | Citar fonte               | Toda resposta lista os trechos usados no formato "nome.pdf, p. 12"                                 |
| RF08  | Filtrar por documento     | Com um documento selecionado, só trechos dele são usados                                           |
| RF09  | Sem resposta              | Pergunta fora do conteúdo dos PDFs recebe "Não encontrei isso nos documentos enviados"             |
| RNF01 | Qualidade de código       | `pnpm lint` e `pnpm test` passam no GitHub Actions a cada push                                     |
| RNF02 | Commits                   | Commit fora do padrão Conventional Commits é bloqueado localmente                                  |
| RNF03 | Configuração              | Provedor de respostas, modelos, URL do Ollama e do banco ficam no `.env`; existe um `.env.example` |
| RNF04 | Provedor de respostas     | Trocar `LLM_PROVIDER` entre `ollama` e `groq` muda quem gera a resposta sem mudar código           |

---

## 5. Stack e arquitetura

Uma aplicação Next.js faz tudo: mostra as telas, recebe os PDFs e conversa com o Ollama e com o banco.

```
┌──────────────────────────── Seu computador ────────────────────────────┐
│                                                                        │
│  ┌──────────────┐  HTTP  ┌────────────────────┐       ┌──────────────┐ │
│  │  Navegador   │ ─────► │ Next.js (servidor) │ ────► │    Ollama    │ │
│  │ Envio de PDF │        │ Rotas em app/api   │       │ llama3.2:3b  │ │
│  │ Chat c/ fonte│        │ Ingestão e busca   │       │ nomic-embed  │ │
│  └──────────────┘        └─────────┬──────────┘       └──────────────┘ │
│                                    │                                   │
└────────────────────────────────────┼───────────────────────────────────┘
                                     │ Prisma e SQL
                          ┌──────────▼───────────┐
                          │ Neon Postgres (nuvem)│
                          │ Documentos e trechos │
                          │ Busca vetorial       │
                          └──────────────────────┘
```

O navegador só fala com o Next.js; o Next.js chama o Ollama para gerar vetores e respostas e guarda tudo no Neon.

**Provedor de respostas (opcional):** com `LLM_PROVIDER=groq` no `.env`, as respostas passam a ser geradas pelo Groq (nuvem, plano gratuito, API compatível com OpenAI) em vez do `llama3.2:3b` local. Isso ajuda em PCs mais fracos. Os embeddings continuam sempre no Ollama (`nomic-embed-text` é leve), para que os vetores salvos no banco não dependam do provedor escolhido.

- Com Groq, os trechos dos PDFs usados em cada pergunta são enviados para fora do computador. Não use com documentos sigilosos.
- O plano gratuito tem limite de requisições; ao estourar, o Groq responde `429` e a rota de chat repassa a mensagem de erro.
- O padrão é `ollama`: o projeto continua funcionando 100% local e sem conta extra.

| Camada         | Ferramenta                                                                  |
| -------------- | --------------------------------------------------------------------------- |
| Framework      | Next.js (App Router) + TypeScript                                           |
| Interface      | Tailwind CSS + shadcn/ui                                                    |
| Banco          | Neon Postgres (plano gratuito) + pgvector                                   |
| ORM            | Prisma 7 + `@prisma/adapter-pg`                                             |
| IA             | Ollama com `llama3.2:3b` e `nomic-embed-text`; Groq opcional para respostas |
| Leitura de PDF | unpdf                                                                       |
| Validação      | Zod                                                                         |
| Testes         | Vitest                                                                      |
| Qualidade      | ESLint + Prettier                                                           |
| Commits        | commitlint + husky + release-please                                         |
| Pacotes        | pnpm                                                                        |
| CI             | GitHub Actions                                                              |

---

## 6. Modelo de dados

Duas tabelas: `Document` guarda o PDF enviado e `Chunk` guarda cada trecho de texto com o seu vetor (embedding).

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
```

- **Prisma 7:** a URL do banco fica em `prisma.config.ts` (lida do `.env` com `dotenv`), não no schema. A conexão usa o adapter `@prisma/adapter-pg`, criado em `lib/db/client.ts`. O cliente é gerado em `lib/generated/prisma` pelo `pnpm install` (script `postinstall`) e não vai para o Git.
- Migrações: `pnpm db:migrate` aplica as pastas de `prisma/migrations/` no banco do `.env`.
- `vector(768)`: o modelo `nomic-embed-text` gera vetores de 768 números.
- `onDelete: Cascade`: apagar um documento apaga os trechos dele (RF05).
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
3. Extrair o texto página por página com `unpdf`. Sem texto, marcar `ERROR` (RF03).
4. Dividir cada página em trechos de cerca de 1.000 caracteres, com 200 de sobreposição.
5. Gerar o embedding de cada trecho no Ollama (`nomic-embed-text`).
6. Salvar os trechos com página e vetor; marcar o documento como `READY`.

**Pergunta**

1. Gerar o embedding da pergunta com o mesmo modelo.
2. Buscar no pgvector os 5 trechos mais parecidos (distância de cosseno, operador `<=>`), filtrando por documento se houver seleção (RF08).
3. Se nenhum trecho passar do limite de similaridade, responder "Não encontrei isso nos documentos enviados" sem chamar o LLM (RF09).
4. Montar o prompt: instruções + trechos numerados [1] a [5] com nome e página + pergunta.
5. Enviar ao provedor configurado (Ollama com `llama3.2:3b`, ou Groq) e transmitir a resposta em streaming.
6. Mostrar abaixo da resposta as fontes citadas (RF07).

**Regras do prompt**

- Responder só com base nos trechos fornecidos, em português.
- Indicar o número do trecho usado, por exemplo [2].
- Se os trechos não tiverem a resposta, dizer isso em vez de inventar.

### Variáveis de ambiente (`.env.example`)

```env
DATABASE_URL="postgresql://usuario:senha@host.neon.tech/arquivista?sslmode=require"
OLLAMA_URL="http://localhost:11434"
CHAT_MODEL="llama3.2:3b"
EMBED_MODEL="nomic-embed-text"
LLM_PROVIDER="ollama"          # "ollama" (local) ou "groq" (nuvem, opcional)
GROQ_API_KEY=""                # obrigatória só com LLM_PROVIDER="groq"
GROQ_MODEL="llama-3.1-8b-instant"
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
TOP_K=5
MIN_SIMILARITY=0.5
MAX_FILE_MB=20
```

Os valores de trecho, quantidade e limite de similaridade são pontos de partida; ajuste depois de testar com PDFs reais.

---

## 8. Rotas da API

Route Handlers do Next.js em `app/api/`. Toda entrada é validada com Zod.

| Método | Rota                  | Entrada                                  | Resposta                                            |
| ------ | --------------------- | ---------------------------------------- | --------------------------------------------------- |
| POST   | `/api/documents`      | `multipart/form-data` com o campo `file` | `201` com o documento criado; `400` se inválido     |
| GET    | `/api/documents`      | —                                        | `200` com a lista de documentos                     |
| DELETE | `/api/documents/[id]` | id na URL                                | `204`; `404` se não existir                         |
| POST   | `/api/chat`           | JSON `{ question, documentId? }`         | Texto em streaming; fontes no cabeçalho `X-Sources` |

**Erros:** sempre no formato `{ "error": "mensagem em português" }`. Se o Ollama estiver desligado, a rota de chat responde `503` com "Ollama não está rodando". Com Groq, falha de rede ou chave inválida responde `503` com "Groq indisponível", e limite estourado responde `429` com "Limite gratuito do Groq atingido, tente novamente em instantes".

---

## 9. Estrutura de pastas

```
arquivista/
├── app/
│   ├── page.tsx                     # tela principal: documentos + chat
│   └── api/
│       ├── documents/route.ts       # POST (enviar) e GET (listar)
│       ├── documents/[id]/route.ts  # DELETE (excluir)
│       └── chat/route.ts            # POST (perguntar) com streaming
├── components/
│   ├── documents/                   # UploadArea, DocumentList
│   └── chat/                        # ChatPanel, SourceList
├── lib/
│   ├── config/
│   │   └── env.ts                   # lê e valida o .env com Zod
│   ├── db/
│   │   ├── client.ts                # instância do Prisma
│   │   └── vector-store.ts          # SQL do pgvector (salvar e buscar vetores)
│   ├── ai/
│   │   ├── ollama.ts                # embeddings e geração local
│   │   ├── groq.ts                  # geração via Groq
│   │   └── provider.ts              # escolhe o provedor de respostas pelo .env
│   ├── documents/
│   │   ├── pdf.ts                   # extração de texto por página
│   │   ├── chunker.ts               # divisão em trechos
│   │   └── ingest.ts                # fluxo completo: PDF → trechos → banco
│   ├── chat/
│   │   ├── prompt.ts                # montagem do prompt com trechos numerados
│   │   └── answer.ts                # fluxo completo: pergunta → busca → resposta
│   └── generated/prisma/            # cliente gerado pelo Prisma (fora do Git)
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── tests/                           # chunker, prompt, validações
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

**Escopos permitidos:** `app`, `chat`, `docs-api`, `pdf`, `chunker`, `db`, `ollama`, `llm`, `ui`, `deps`, `readme`, `spec`.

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
        'ollama',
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

7 etapas, cerca de 4 semanas com algumas horas por dia. Cada etapa termina com algo que funciona e pode ser testado.

**Etapa 1 — Base do projeto**

- [x] `chore: inicializa projeto next.js com typescript e pnpm`
- [x] `chore: configura eslint e prettier`
- [x] `chore: configura commitlint e husky`
- [x] `ci: roda lint no github actions`

**Etapa 2 — Banco de dados**

- [x] `chore(db): adiciona prisma e conexão com neon`
- [x] `feat(db): cria schema de documentos e trechos com pgvector`
- [x] `feat(db): cria índice hnsw para embeddings`

**Etapa 3 — Ollama e provedor de respostas**

- [ ] `feat(ollama): adiciona cliente com embeddings e geração`
- [ ] `feat(app): valida variáveis de ambiente com zod`
- [ ] `feat(llm): adiciona groq como provedor opcional de respostas`
- [ ] `test(llm): cobre escolha do provedor e streaming`

**Etapa 4 — Ingestão**

- [ ] `feat(pdf): extrai texto por página`
- [ ] `feat(chunker): divide páginas em trechos com sobreposição`
- [ ] `test(chunker): cobre tamanho e sobreposição dos trechos`
- [ ] `feat(docs-api): cria rotas de envio, listagem e exclusão`

**Etapa 5 — Pergunta e resposta**

- [ ] `feat(db): implementa busca por similaridade`
- [ ] `feat(chat): monta prompt com trechos numerados`
- [ ] `feat(chat): responde em streaming com fontes`
- [ ] `test(chat): cobre montagem do prompt e caso sem resultado`

**Etapa 6 — Interface**

- [ ] `feat(ui): cria área de envio e lista de documentos`
- [ ] `feat(ui): cria painel de chat com fontes clicáveis`
- [ ] `feat(ui): adiciona filtro por documento`

**Etapa 7 — Publicação**

- [ ] `ci: roda testes no github actions`
- [ ] `docs(readme): descreve instalação, arquitetura e decisões`
- [ ] `docs(readme): adiciona tutorial de uso`
- [ ] `chore: configura release-please e publica v0.1.0`

---

## 12. Decisões em aberto

- [ ] Nome **Arquivista** (alternativas: _Consulta_, _DocTalk_)
- [ ] Uma única aplicação Next.js, ou API separada em Fastify
- [ ] Ollama local com `llama3.2:3b` e `nomic-embed-text`
- [x] Groq como provedor opcional de respostas (padrão continua Ollama)
- [ ] Banco Neon gratuito, também em desenvolvimento
- [ ] Escopo do MVP, incluindo o que ficou de fora
- [ ] Commits em português
- [x] Demonstração por tutorial de uso no README, sem GIF e sem deploy online
