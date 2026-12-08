import { z } from 'zod';
import { deleteDocument } from '@/lib/documents/ingest';

const idSchema = z.string().min(1).max(100);

// DELETE /api/documents/:id — apaga o documento e todos os seus trechos.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const result = idSchema.safeParse((await params).id);
  if (!result.success) return Response.json({ error: 'Id inválido' }, { status: 400 });

  const deleted = await deleteDocument(result.data);
  if (!deleted) return Response.json({ error: 'Documento não encontrado' }, { status: 404 });

  return new Response(null, { status: 204 });
}
