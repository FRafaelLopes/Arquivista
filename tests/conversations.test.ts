import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/db/client', () => ({ getDb: () => ({}) }));

const { collectText, conversationTitle } = await import('../lib/chat/conversations');

async function readAll(stream: ReadableStream<string>): Promise<string> {
  const reader = stream.getReader();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += value;
  }
}

function streamOf(pieces: string[]): ReadableStream<string> {
  return new ReadableStream({
    start(controller) {
      pieces.forEach((piece) => controller.enqueue(piece));
      controller.close();
    },
  });
}

describe('conversationTitle', () => {
  it('usa a pergunta inteira quando é curta', () => {
    expect(conversationTitle('  Qual é o   prazo? ')).toBe('Qual é o prazo?');
  });

  it('corta perguntas longas sem partir palavras', () => {
    const title = conversationTitle(
      'Quais documentos preciso apresentar no dia da inscrição para comprovar a residência?',
    );
    expect(title.length).toBeLessThanOrEqual(61);
    expect(title.endsWith('…')).toBe(true);
    expect(title).toBe('Quais documentos preciso apresentar no dia da inscrição…');
  });
});

describe('collectText', () => {
  it('repassa o texto e entrega a resposta completa no fim', async () => {
    const onDone = vi.fn(async () => {});
    const text = await readAll(
      streamOf(['Olá', ', ', 'mundo [1]']).pipeThrough(collectText(onDone)),
    );

    expect(text).toBe('Olá, mundo [1]');
    expect(onDone).toHaveBeenCalledWith('Olá, mundo [1]');
  });

  it('não quebra a resposta se o salvamento falhar', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onDone = vi.fn(async () => {
      throw new Error('banco fora do ar');
    });

    await expect(readAll(streamOf(['ok']).pipeThrough(collectText(onDone)))).resolves.toBe('ok');
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});
