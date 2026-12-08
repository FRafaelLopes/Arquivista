import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client';
import { db } from './client';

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
