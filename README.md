<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/arquivista-branco.svg">
    <img src="public/brand/arquivista-preto.svg" alt="Arquivista" width="320">
  </picture>
</p>

<p align="center">
  Chat que responde perguntas sobre os seus PDFs, sempre citando o documento e a página.
</p>

---

> 🚧 **Em desenvolvimento.** Instalação, arquitetura e tutorial de uso chegam ao final do projeto (Etapa 7 do roadmap).

## O que é

Achar uma informação em PDFs longos, como editais, leis ou manuais, toma tempo, e chatbots comuns inventam respostas sem fonte. No Arquivista, você envia os PDFs e pergunta. A resposta vem acompanhada dos trechos usados, no formato **"edital.pdf, p. 12"**. Se a resposta não estiver nos documentos, ele diz isso em vez de inventar.

O projeto mostra **RAG** (_Retrieval-Augmented Generation_) de ponta a ponta: primeiro busca os trechos relevantes e só depois pede para a IA responder com base neles.

## Stack

- **Next.js** (App Router) + TypeScript: telas e API na mesma aplicação
- **Neon Postgres** + **pgvector**: documentos, trechos e busca vetorial
- **Prisma 7**: acesso ao banco
- **Transformers.js** + **EmbeddingGemma**: embeddings multilíngues gerados localmente
- **Groq** (plano gratuito): geração das respostas em streaming
- **Zod**, **Vitest**, **ESLint**, **Prettier**, **commitlint** + **husky**

Custo zero: nenhuma API paga, sem Docker.

## Andamento

- [x] Base do projeto
- [x] Banco de dados
- [x] Embeddings e respostas
- [x] Ingestão de PDFs
- [ ] Pergunta e resposta
- [ ] Interface
- [ ] Publicação

Detalhes completos na [especificação](SPEC.md).
