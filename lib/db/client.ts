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

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
