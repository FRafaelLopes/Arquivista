import { connection } from 'next/server';
import { z } from 'zod';
import { getSourceExcerpt } from '@/lib/chat/answer';

const idSchema = z.string().min(1).max(100);

// GET /api/chunks/:id — texto de um trecho citado numa resposta (fontes clicáveis).
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection(); // sempre consulta o banco na hora
  const result = idSchema.safeParse((await params).id);
  if (!result.success) return Response.json({ error: 'Id inválido' }, { status: 400 });

  const chunk = await getSourceExcerpt(result.data);
  if (!chunk) return Response.json({ error: 'Trecho não encontrado' }, { status: 404 });

  return Response.json({
    id: chunk.id,
    documentName: chunk.document.name,
    page: chunk.page,
    content: chunk.content,
  });
}
