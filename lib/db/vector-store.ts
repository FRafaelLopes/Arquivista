import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client';
import { getDb } from './client';

// O Prisma não sabe ler nem gravar o tipo `vector` do pgvector,
// então as operações com vetores ficam aqui, escritas em SQL.

export type ChunkToStore = {
  page: number;
  content: string;
  embedding: number[];
};

// Quantas linhas mandar em cada INSERT: menos idas e vindas ao banco.
const INSERT_BATCH_SIZE = 100;

// O pgvector recebe vetores como texto no formato "[0.1,0.2,...]".
function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(',')}]`;
}

// Salva os trechos de um documento. Tudo numa transação: ou entram todos, ou nenhum.
export async function insertChunks(documentId: string, chunks: ChunkToStore[]): Promise<void> {
  const db = getDb();
  const inserts = [];

  for (let i = 0; i < chunks.length; i += INSERT_BATCH_SIZE) {
    const rows = chunks
      .slice(i, i + INSERT_BATCH_SIZE)
      .map(
        (chunk) =>
          Prisma.sql`(${randomUUID()}, ${documentId}, ${chunk.page}, ${chunk.content}, ${toVectorLiteral(chunk.embedding)}::vector)`,
      );

    inserts.push(
      db.$executeRaw`INSERT INTO "Chunk" ("id", "documentId", "page", "content", "embedding") VALUES ${Prisma.join(rows)}`,
    );
  }

  await db.$transaction(inserts);
}

export type SimilarChunk = {
  chunkId: string;
  documentId: string;
  documentName: string;
  page: number;
  content: string;
  similarity: number; // de 0 a 1: quanto mais perto de 1, mais parecido com a pergunta
};

export type SearchOptions = {
  topK: number; // quantos trechos trazer, no máximo
  minSimilarity: number; // trechos abaixo disso são descartados (RF09)
  documentId?: string; // se informado, busca só nesse documento (RF08)
};

// Busca os trechos mais parecidos com a pergunta.
// O operador `<=>` do pgvector calcula a distância de cosseno (0 = idênticos);
// a similaridade é o contrário: 1 - distância.
export async function searchSimilar(
  embedding: number[],
  { topK, minSimilarity, documentId }: SearchOptions,
): Promise<SimilarChunk[]> {
  const db = getDb();
  const vector = toVectorLiteral(embedding);
  const onlyDocument = documentId ? Prisma.sql`AND c."documentId" = ${documentId}` : Prisma.empty;

  const rows = await db.$queryRaw<SimilarChunk[]>`
    SELECT c."id" AS "chunkId", c."documentId", d."name" AS "documentName", c."page", c."content",
           1 - (c."embedding" <=> ${vector}::vector) AS "similarity"
    FROM "Chunk" c
    JOIN "Document" d ON d."id" = c."documentId"
    WHERE d."status" = 'READY' ${onlyDocument}
    ORDER BY c."embedding" <=> ${vector}::vector
    LIMIT ${topK}`;

  return rows.filter((row) => row.similarity >= minSimilarity);
}
