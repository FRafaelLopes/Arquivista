import type { Source } from '@/lib/chat/answer';

// Envia a pergunta para POST /api/chat e lê a resposta aos pedaços (streaming).
// As fontes chegam antes do texto, no cabeçalho X-Sources.

type Handlers = {
  onSources: (sources: Source[]) => void;
  onText: (piece: string) => void;
};

export async function ask(
  question: string,
  documentId: string | undefined,
  { onSources, onText }: Handlers,
): Promise<void> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, documentId }),
  });

  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? 'Não foi possível gerar a resposta');
  }

  const header = res.headers.get('X-Sources');
  onSources(header ? JSON.parse(decodeURIComponent(header)) : []);

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    onText(value);
  }
}
