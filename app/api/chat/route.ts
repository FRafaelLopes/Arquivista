import { z } from 'zod';
import { GroqError } from '@/lib/ai/groq';
import { answerQuestion } from '@/lib/chat/answer';
import { HISTORY_TURNS } from '@/lib/chat/prompt';
import {
  collectText,
  createConversation,
  recentTurns,
  saveMessage,
  scopeName,
} from '@/lib/chat/conversations';

const bodySchema = z.object({
  question: z
    .string({ message: 'Escreva uma pergunta' })
    .trim()
    .min(1, 'Escreva uma pergunta')
    .max(1000, 'A pergunta pode ter no máximo 1000 caracteres'),
  documentId: z.string().min(1).max(100).optional(),
  conversationId: z.string().min(1).max(100).optional(), // sem ele, começa uma conversa nova
});

// POST /api/chat: responde à pergunta em streaming (o texto chega aos pedaços).
// As fontes vão no cabeçalho X-Sources, como JSON codificado com encodeURIComponent,
// porque cabeçalhos HTTP não aceitam acentos (ex.: "edição.pdf").
// A conversa usada vai no cabeçalho X-Conversation-Id, e a resposta é salva quando termina.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { question, documentId } = parsed.data;

  // Numa conversa que já existe, as últimas perguntas ajudam a entender a nova.
  const history = parsed.data.conversationId
    ? await recentTurns(parsed.data.conversationId, HISTORY_TURNS)
    : [];
  if (history === null) {
    return Response.json({ error: 'Conversa não encontrada' }, { status: 404 });
  }

  try {
    // O nome do documento filtrado é buscado ao mesmo tempo que a resposta.
    const [{ sources, stream }, scope] = await Promise.all([
      answerQuestion(question, { documentId, history }),
      scopeName(documentId),
    ]);

    // A conversa nova só é criada depois que o Groq respondeu, para não sobrar conversa vazia.
    const conversationId = parsed.data.conversationId ?? (await createConversation(question)).id;

    const saved = stream.pipeThrough(
      collectText((answer) => saveMessage(conversationId, { question, answer, sources, scope })),
    );

    return new Response(saved.pipeThrough(new TextEncoderStream()), {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Sources': encodeURIComponent(JSON.stringify(sources)),
        'X-Conversation-Id': conversationId,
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
