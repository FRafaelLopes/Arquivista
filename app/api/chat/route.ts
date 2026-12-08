import { z } from 'zod';
import { GroqError } from '@/lib/ai/groq';
import { answerQuestion } from '@/lib/chat/answer';

const bodySchema = z.object({
  question: z
    .string({ message: 'Escreva uma pergunta' })
    .trim()
    .min(1, 'Escreva uma pergunta')
    .max(1000, 'A pergunta pode ter no máximo 1000 caracteres'),
  documentId: z.string().min(1).max(100).optional(),
});

// POST /api/chat: responde à pergunta em streaming (o texto chega aos pedaços).
// As fontes vão no cabeçalho X-Sources, como JSON codificado com encodeURIComponent,
// porque cabeçalhos HTTP não aceitam acentos (ex.: "edição.pdf").
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  try {
    const { sources, stream } = await answerQuestion(parsed.data.question, parsed.data.documentId);

    return new Response(stream.pipeThrough(new TextEncoderStream()), {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Sources': encodeURIComponent(JSON.stringify(sources)),
      },
    });
  } catch (error) {
    if (error instanceof GroqError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error('Falha ao responder pergunta', error);
    return Response.json({ error: 'Não foi possível gerar a resposta' }, { status: 500 });
  }
}
