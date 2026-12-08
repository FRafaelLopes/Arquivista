import type { Source } from '@/lib/chat/answer';

// Envia a pergunta para POST /api/chat e lê a resposta aos pedaços (streaming).
// As fontes chegam antes do texto, no cabeçalho X-Sources, e o id da conversa
// (nova ou a mesma) no cabeçalho X-Conversation-Id.

type Handlers = {
  onStart: (info: { sources: Source[]; conversationId: string | null }) => void;
  onText: (piece: string) => void;
};

type Request = {
  question: string;
  documentId?: string;
  conversationId?: string;
};

export async function ask(request: Request, { onStart, onText }: Handlers): Promise<void> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? 'Não foi possível gerar a resposta');
  }

  const header = res.headers.get('X-Sources');
  onStart({
    sources: header ? JSON.parse(decodeURIComponent(header)) : [],
    conversationId: res.headers.get('X-Conversation-Id'),
  });

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    onText(value);
  }
}
