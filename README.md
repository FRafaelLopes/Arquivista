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

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/tela-escura.png">
    <img src="docs/tela-clara.png" alt="Tela do Arquivista: lista de documentos à esquerda e, à direita, uma resposta com a fonte edital-vila-nova.pdf, p. 2 aberta mostrando o trecho do PDF" width="900">
  </picture>
</p>

---

## O que é

Achar uma informação em PDFs longos, como editais, leis ou manuais, toma tempo, e chatbots comuns inventam respostas sem fonte. No Arquivista, você envia os PDFs e pergunta. A resposta vem acompanhada dos trechos usados, no formato **"edital.pdf, p. 12"**. Se a resposta não estiver nos documentos, ele diz isso em vez de inventar.

O projeto implementa **RAG** (_Retrieval-Augmented Generation_) de ponta a ponta: primeiro busca os trechos relevantes e só depois pede para a IA responder com base neles.

## Vantagens

- **Não inventa.** Toda resposta cita o documento e a página, e cada citação abre o trecho exato do PDF para conferir. Se a resposta não estiver nos documentos, ele diz isso em vez de improvisar.
- **Custo zero.** Nenhuma API paga, nenhum cartão de crédito e nada de Docker. As respostas vêm do plano gratuito do Groq, e o banco fica no plano gratuito do Neon.
- **Privacidade cuidada.** O texto dos PDFs fica no seu próprio banco Neon, e os embeddings e o OCR rodam no seu computador. O Groq recebe só os trechos usados em cada pergunta. O app só aceita conexões do próprio computador, então ninguém da sua rede abre os seus documentos.
- **Lê até PDF escaneado.** Páginas que são só imagem passam por OCR, também no seu computador.
- **Conversa de verdade.** Entende perguntas como "e onde vai ser?" a partir das anteriores, e as conversas ficam salvas para retomar depois.
- **Feito para o português.** O modelo de embeddings foi escolhido depois de comparar quatro opções com perguntas em português.
- **Fácil de usar.** Dois cliques em `iniciar.cmd` conferem a configuração, atualizam o banco e abrem o navegador.

## Funcionalidades

- Envio de PDFs (até 20 MB), com status "processando", "pronto" ou "erro"
- PDFs escaneados também funcionam: as páginas que são só imagem passam por OCR, no seu computador
- Respostas em streaming (aparecem enquanto são escritas), em português
- Fontes clicáveis: cada `[1]` da resposta abre o trecho exato do PDF
- Filtro para perguntar sobre um documento só ou sobre todos
- Conversas salvas no banco: dá para voltar a uma conversa antiga, com as fontes, ou começar outra
- Perguntas de acompanhamento: na mesma conversa, "e onde vai ser?" é entendida a partir das perguntas anteriores
- "Não encontrei isso nos documentos enviados" quando a resposta não está nos PDFs, sem nem chamar a IA
- Tema claro e escuro, seguindo o sistema

## Como funciona

**Ao enviar um PDF**, o texto é extraído página por página (as páginas sem texto, como as escaneadas, são lidas com OCR pelo Tesseract), dividido em trechos de ~1.000 caracteres (com 200 de sobreposição, para não perder frases na "emenda") e cada trecho vira um vetor de 768 números, que representa o seu significado.

**Ao perguntar**, se a conversa já tem perguntas, o Groq primeiro reescreve a nova de forma completa ("e onde vai ser?" vira "Onde vai ser a vacinação contra a gripe?"). Depois a pergunta também vira um vetor. O banco encontra os trechos com vetores mais próximos (distância de cosseno no pgvector) e só esses trechos, numerados, vão para o modelo de linguagem, com a instrução de responder apenas com base neles e citar o número de cada um.

```mermaid
flowchart LR
  subgraph Envio
    A[PDF] --> B[Texto por página<br/>unpdf + OCR]
    B --> C[Trechos de ~1.000<br/>caracteres]
    C --> D[Embeddings<br/>EmbeddingGemma]
    D --> E[(Neon Postgres<br/>pgvector)]
  end
  subgraph Pergunta
    F[Pergunta] --> F2[Reescrita com<br/>a conversa]
    F2 --> G[Embedding]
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
| Leitura de PDF | unpdf; OCR com tesseract.js, rodando localmente                    |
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
└── api/                     # rotas: documents, chat, chunks, conversations
components/
├── Workspace.tsx            # junta a coluna da esquerda e o chat
├── documents/               # envio e lista de documentos
└── chat/                    # painel de chat, fontes e lista de conversas
lib/
├── config/env.ts            # lê e valida o .env com Zod
├── db/                      # Prisma e SQL do pgvector
├── ai/                      # embeddings locais e cliente do Groq
├── documents/               # PDF → trechos → banco
└── chat/                    # prompt, fluxo da pergunta e conversas salvas
prisma/                      # schema e migrações
scripts/iniciar.mjs          # inicia tudo com um comando
tests/                       # Vitest
```

## Como rodar

### Pré-requisitos

- [Node.js](https://nodejs.org) 20 ou mais recente
- [pnpm](https://pnpm.io): `npm install -g pnpm`
- Conta gratuita no [Neon](https://neon.tech) e no [Groq](https://console.groq.com), nenhuma pede cartão
- Cerca de 400 MB livres em disco para o modelo de embeddings, baixado automaticamente no primeiro uso

### Passo a passo

1. Clone o repositório:

   ```bash
   git clone https://github.com/FRafaelLopes/Arquivista.git
   cd Arquivista
   ```

2. Copie o arquivo de exemplo das variáveis de ambiente (o passo 5 também faz isso, se você esquecer):

   ```bash
   cp .env.example .env
   ```

3. No [Neon](https://console.neon.tech), crie um projeto e, em **Connect**, copie as duas conexões: a com _pooler_ vai em `DATABASE_URL` e a direta em `DATABASE_URL_UNPOOLED`.

4. No [Groq](https://console.groq.com/keys), crie uma chave (**Create API Key**) e cole em `GROQ_API_KEY`.

5. Inicie. No Windows, dê dois cliques em **`iniciar.cmd`**. Em qualquer sistema, rode:

   ```bash
   pnpm iniciar
   ```

   O comando confere o `.env`, instala as dependências (só na primeira vez), cria ou atualiza as tabelas no banco, sobe a aplicação e abre http://localhost:3000 no navegador. Para encerrar, feche a janela ou aperte **Ctrl + C**.

   Se preferir fazer por partes: `pnpm install`, depois `pnpm db:migrate` e por fim `pnpm dev`.

### Scripts

| Comando                     | O que faz                                    |
| --------------------------- | -------------------------------------------- |
| `pnpm iniciar`              | Confere tudo, inicia e abre o navegador      |
| `pnpm dev`                  | Inicia em modo de desenvolvimento            |
| `pnpm build` / `pnpm start` | Gera e roda a versão de produção             |
| `pnpm test`                 | Roda os testes (não usam banco nem internet) |
| `pnpm lint` / `pnpm format` | Verifica o código / formata com Prettier     |
| `pnpm typecheck`            | Gera os tipos das rotas e checa o TypeScript |
| `pnpm db:migrate`           | Aplica as migrações no banco do `.env`       |

## Tutorial de uso

**1. Envie os PDFs.** Clique na área **Enviar PDFs** ou arraste os arquivos até ela. Cada documento aparece na lista como **Processando** e, em alguns segundos, muda sozinho para **Pronto**. No primeiro envio, o modelo de embeddings é baixado (cerca de 300 MB), então esse demora um pouco mais.

> Se o arquivo não for PDF, estiver vazio ou passar de 20 MB, uma mensagem explica o motivo. PDFs escaneados (só imagem) são lidos com OCR e demoram mais: alguns segundos por página. No primeiro, os dados do português para o OCR são baixados (cerca de 2,5 MB). Se nem o OCR encontrar texto, o documento fica com status **Erro** e a mensagem "PDF sem texto legível".

**2. Pergunte.** Escreva a pergunta na caixa de baixo e aperte **Enter** (ou clique em **Perguntar**). **Shift + Enter** quebra a linha. A resposta aparece enquanto é escrita.

**3. Confira as fontes.** Cada número cinza na resposta, como `1`, indica de qual trecho veio a informação. Abaixo da resposta ficam as fontes usadas, no formato `edital.pdf, p. 2`. Clique numa fonte (ou no número) para ver o trecho exato do PDF, como na imagem do topo.

**4. Pergunte sobre um documento só.** Escolha o documento em **Perguntar sobre**, ou clique no nome dele na lista. Ele fica destacado com **Filtrando**, e a pergunta passa a usar só os trechos dele. Clique no nome de novo, ou escolha **Todos os documentos**, para voltar.

<p align="center">
  <img src="docs/filtro.png" alt="Filtro ativo no manual-cafeteira.pdf: a pergunta sobre descalcificação é respondida com a fonte do manual, e a pergunta sobre o prazo de inscrição, que está no edital, recebe Não encontrei isso nos documentos enviados" width="900">
</p>

**5. Quando a resposta não está nos documentos**, o Arquivista responde "Não encontrei isso nos documentos enviados." em vez de inventar. Na imagem acima, o prazo de inscrição existe no edital, mas o filtro está no manual da cafeteira.

**6. Volte a uma conversa.** Cada conversa é salva sozinha e aparece em **Conversas**, com o título da primeira pergunta. Clique numa delas para ver de novo as perguntas, as respostas e as fontes, e continuar perguntando. **+ Nova conversa** começa outra do zero.

**7. Exclua o que não precisa mais.** O botão **Excluir** de cada documento apaga o PDF e todos os trechos dele do banco. O de cada conversa apaga só a conversa. Se o documento de uma conversa antiga for excluído, as fontes continuam listadas, mas o trecho não abre mais.

## Privacidade

Os PDFs e os vetores ficam no seu banco Neon. Os trechos usados em cada pergunta são enviados ao Groq para gerar a resposta, então não use o Arquivista com documentos sigilosos.

A aplicação só aceita conexões do próprio computador (`127.0.0.1`): outros aparelhos da mesma rede Wi-Fi ou VPN não conseguem abri-la. Como não há login, não troque isso por `-H 0.0.0.0` numa rede em que você não confia.

## Limitações e próximos passos

- O OCR depende da qualidade da imagem: digitalizações tortas, manuscritos ou com baixa resolução podem sair com erros
- Sem login: documentos e conversas ficam visíveis para quem usa a aplicação. O login faz sentido junto com uma hospedagem online
- A IA lê só as últimas 3 perguntas da conversa
- Possíveis melhorias: outros formatos (DOCX, TXT), login, modo 100% offline com um modelo de linguagem local

---

A especificação completa, com requisitos e roadmap, está em [SPEC.md](SPEC.md). Commits seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).
