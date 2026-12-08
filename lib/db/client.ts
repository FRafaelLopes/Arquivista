import { PrismaPg } from '@prisma/adapter-pg';
import { getEnv } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';

// No Prisma 7 a conexão passa por um "adapter": aqui o driver `pg` do Node.
function createClient() {
  const adapter = new PrismaPg({ connectionString: getEnv().DATABASE_URL });
  return new PrismaClient({ adapter });
}

// Em desenvolvimento o Next.js recarrega os módulos a cada mudança.
// Guardar o cliente em globalThis evita abrir uma conexão nova a cada reload.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// O cliente só é criado no primeiro uso, não ao importar este arquivo.
// Assim o `next build` (que importa as rotas para analisá-las) funciona sem o .env.
export function getDb(): PrismaClient {
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}
