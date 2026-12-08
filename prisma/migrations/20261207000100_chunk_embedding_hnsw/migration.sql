-- Índice HNSW para busca vetorial rápida por distância de cosseno (operador <=>).
-- Escrito à mão: o Prisma não sabe declarar índices HNSW no schema.prisma.
-- ATENÇÃO: se um `prisma migrate dev` futuro gerar `DROP INDEX "chunk_embedding_idx"`,
-- apague essa linha da migração gerada antes de aplicar.
CREATE INDEX "chunk_embedding_idx" ON "Chunk" USING hnsw ("embedding" vector_cosine_ops);
