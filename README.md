<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/arquivista-branco.svg">
    <img src="public/brand/arquivista-preto.svg" alt="Arquivista" width="320">
  </picture>
</p>

<p align="center">
  Chat que responde perguntas sobre os seus PDFs, sempre citando o documento e a página.
</p>

<p align="center">
  <a href="https://github.com/FRafaelLopes/Arquivista/actions/workflows/ci.yml"><img src="https://github.com/FRafaelLopes/Arquivista/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

---

## O que é

Achar uma informação em PDFs longos, como editais, leis ou manuais, toma tempo, e chatbots comuns inventam respostas sem fonte. No Arquivista, você envia os PDFs e pergunta. A resposta vem acompanhada dos trechos usados, no formato **"edital.pdf, p. 12"**. Se a resposta não estiver nos documentos, ele diz isso em vez de inventar.

O projeto implementa **RAG** (_Retrieval-Augmented Generation_) de ponta a ponta: primeiro busca os trechos relevantes e só depois pede para a IA responder com base neles.

**Custo zero:** nenhuma API paga e nada de Docker. Os embeddings rodam no seu computador; as respostas vêm do plano gratuito do Groq; o banco fica no plano gratuito do Neon.

## Funcionalidades

- Envio de PDFs com texto (até 20 MB), com status "processando", "pronto" ou "erro"
- Respostas em streaming (aparecem enquanto são escritas), em português
- Fontes clicáveis: cada `[1]` da resposta abre o trecho exato do PDF
- Filtro para perguntar sobre um documento só ou sobre todos
- "Não encontrei isso nos documentos enviados" quando a resposta não está nos PDFs, sem nem chamar a IA
- Tema claro e escuro, seguindo o sistema

## Como funciona

**Ao enviar um PDF**, o texto é extraído página por página, dividido em trechos de ~1.000 caracteres (com 200 de sobreposição, para não perder frases na "emenda") e cada trecho vira um vetor de 768 números, que representa o seu significado.

**Ao perguntar**, a pergunta também vira um vetor. O banco encontra os trechos com vetores mais próximos (distância de cosseno no pgvector) e só esses trechos, numerados, vão para o modelo de linguagem, com a instrução de responder apenas com base neles e citar o número de cada um.

```mermaid
flowchart LR
  subgraph Envio
    A[PDF] --> B[Texto por página<br/>unpdf]
    B --> C[Trechos de ~1.000<br/>caracteres]
    C --> D[Embeddings<br/>EmbeddingGemma]
    D --> E[(Neon Postgres<br/>pgvector)]
  end
  subgraph Pergunta
    F[Pergunta] --> G[Embedding]
    G --> H{Trechos<br/>parecidos?}
    E -.busca.-> H
    H -- não --> I[Não encontrei]
    H -- sim --> J[Groq<br/>gpt-oss-120b]
    J --> K[Resposta com<br/>fontes]
  end
```

## Stack

| Camada         | Ferramenta                                                         |
| -------------- | ------------------------------------------------------------------ |
| Aplicação      | Next.js 16 (App Router) + TypeScript: telas e API no mesmo projeto |
| Interface      | Tailwind CSS                                                       |
| Banco          | Neon Postgres + pgvector (índice HNSW)                             |
| ORM            | Prisma 7 com `@prisma/adapter-pg`                                  |
| Embeddings     | Transformers.js + EmbeddingGemma, rodando localmente               |
| Respostas      | Groq, modelo `openai/gpt-oss-120b`, via `fetch`                    |
| Leitura de PDF | unpdf                                                              |
| Validação      | Zod                                                                |
| Qualidade      | Vitest, ESLint, Prettier, commitlint + husky, GitHub Actions       |

## Decisões técnicas

- **Embeddings locais com EmbeddingGemma.** O primeiro modelo testado (`nomic-embed-text-v1.5`) foi treinado sobretudo em inglês e, em português, deu nota maior a "Qual é a capital da França?" do que à pergunta certa sobre um edital. Comparei quatro modelos gratuitos: o EmbeddingGemma acertou 5 de 5 perguntas e separou bem as relevantes (similaridade ≥ 0,48) das irrelevantes (≤ 0,23), com a mesma velocidade. Isso permite descartar perguntas fora do assunto antes de chamar a IA.
- **Respostas pelo Groq, não por um modelo local.** Um modelo pequeno rodando sem GPU leva dezenas de segundos por resposta; o Groq responde em cerca de 1 s no plano gratuito. Os embeddings continuam locais, para que os vetores guardados não dependam de serviço externo.
- **Processamento depois da resposta.** O envio responde na hora com status "processando" e a leitura do PDF continua em segundo plano (`after()` do Next.js); a tela consulta a lista a cada 2 s até o status mudar.
- **SQL próprio para vetores.** O Prisma não lê nem grava o tipo `vector`, então essas operações ficam isoladas em [`lib/db/vector-store.ts`](lib/db/vector-store.ts). O índice HNSW é criado por migração SQL manual.
- **Fontes no cabeçalho `X-Sources`.** O corpo da resposta é só o texto em streaming; as fontes vão num cabeçalho, como JSON codificado com `encodeURIComponent`, porque cabeçalhos HTTP não aceitam acentos.
- **Interface só com Tailwind.** Para uma tela pequena, uma biblioteca de componentes acrescentaria dezenas de arquivos sem ganho real.
- **Duas conexões com o Neon.** O app usa a conexão com _pooler_ (`DATABASE_URL`); as migrações usam a conexão direta (`DATABASE_URL_UNPOOLED`), que elas exigem.

## Estrutura

```
app/
├── page.tsx                 # tela principal
└── api/                     # rotas: documents, chat, chunks
components/
├── Workspace.tsx            # junta a coluna de documentos e o chat
├── documents/               # envio e lista de documentos
└── chat/                    # painel de chat e fontes
lib/
├── config/env.ts            # lê e valida o .env com Zod
├── db/                      # Prisma e SQL do pgvector
├── ai/                      # embeddings locais e cliente do Groq
├── documents/               # PDF → trechos → banco
└── chat/                    # prompt e fluxo da pergunta
prisma/                      # schema e migrações
tests/                       # Vitest
```

## Como rodar

### Pré-requisitos

- [Node.js](https://nodejs.org) 20 ou mais recente
- [pnpm](https://pnpm.io): `npm install -g pnpm`
- Conta gratuita no [Neon](https://neon.tech) e no [Groq](https://console.groq.com), nenhuma pede cartão
- Cerca de 400 MB livres em disco para o modelo de embeddings, baixado automaticamente no primeiro uso

### Passo a passo

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/FRafaelLopes/Arquivista.git
   cd Arquivista
   pnpm install
   ```

2. Copie o arquivo de exemplo das variáveis de ambiente:

   ```bash
   cp .env.example .env
   ```

3. No [Neon](https://console.neon.tech), crie um projeto e, em **Connect**, copie as duas conexões: a com _pooler_ vai em `DATABASE_URL` e a direta em `DATABASE_URL_UNPOOLED`.

4. No [Groq](https://console.groq.com/keys), crie uma chave (**Create API Key**) e cole em `GROQ_API_KEY`.

5. Crie as tabelas no banco (a extensão pgvector é ativada pela própria migração):

   ```bash
   pnpm db:migrate
   ```

6. Inicie a aplicação e abra http://localhost:3000:

   ```bash
   pnpm dev
   ```

### Scripts

| Comando                     | O que faz                                    |
| --------------------------- | -------------------------------------------- |
| `pnpm dev`                  | Inicia em modo de desenvolvimento            |
| `pnpm build` / `pnpm start` | Gera e roda a versão de produção             |
| `pnpm test`                 | Roda os testes (não usam banco nem internet) |
| `pnpm lint` / `pnpm format` | Verifica o código / formata com Prettier     |
| `pnpm db:migrate`           | Aplica as migrações no banco do `.env`       |

## Privacidade

Os PDFs e os vetores ficam no seu banco Neon. Os trechos usados em cada pergunta são enviados ao Groq para gerar a resposta, então não use o Arquivista com documentos sigilosos.

## Limitações e próximos passos

- PDFs escaneados (só imagem) não são lidos; precisariam de OCR
- Sem login: todos os documentos ficam visíveis para quem usa a aplicação
- A conversa não é salva; some ao recarregar a página
- Possíveis melhorias: OCR, outros formatos (DOCX, TXT), histórico de conversas, modo 100% offline com um modelo de linguagem local

---

A especificação completa, com requisitos e roadmap, está em [SPEC.md](SPEC.md). Commits seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).
