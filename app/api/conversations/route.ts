import { connection } from 'next/server';
import { listConversations } from '@/lib/chat/conversations';

// GET /api/conversations: lista as conversas salvas, da mais recente para a mais antiga.
export async function GET() {
  await connection(); // sempre consulta o banco na hora, sem cache
  return Response.json(await listConversations());
}
