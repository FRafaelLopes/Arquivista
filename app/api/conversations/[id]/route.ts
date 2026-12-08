import { z } from 'zod';
import { deleteConversation, getConversation } from '@/lib/chat/conversations';

const idSchema = z.string().min(1).max(100);

// GET /api/conversations/:id: a conversa com todas as perguntas e respostas.
export async function GET(_request: Request, ctx: RouteContext<'/api/conversations/[id]'>) {
  const result = idSchema.safeParse((await ctx.params).id);
  if (!result.success) return Response.json({ error: 'Id inválido' }, { status: 400 });

  const conversation = await getConversation(result.data);
  if (!conversation) return Response.json({ error: 'Conversa não encontrada' }, { status: 404 });

  return Response.json(conversation);
}

// DELETE /api/conversations/:id: apaga a conversa e as mensagens dela.
export async function DELETE(_request: Request, ctx: RouteContext<'/api/conversations/[id]'>) {
  const result = idSchema.safeParse((await ctx.params).id);
  if (!result.success) return Response.json({ error: 'Id inválido' }, { status: 400 });

  const deleted = await deleteConversation(result.data);
  if (!deleted) return Response.json({ error: 'Conversa não encontrada' }, { status: 404 });

  return new Response(null, { status: 204 });
}
