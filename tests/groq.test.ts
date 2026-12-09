import { describe, expect, it, vi } from 'vitest';
import { completeChat, GroqError, sseToText, streamChat } from '../lib/ai/groq';

// Nenhum teste chama a internet: o `fetch` é substituído por respostas falsas.

// Simula um texto que chega em vários pedaços, como na rede.
function streamOf(pieces: string[]): ReadableStream<string> {
  return new ReadableStream({
    start(controller) {
      for (const piece of pieces) controller.enqueue(piece);
      controller.close();
    },
  });
}

function sseLine(content: string): string {
  return `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
}

async function readAll(stream: ReadableStream<string>): Promise<string> {
  const reader = stream.getReader();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += value;
  }
}

function fakeFetch(response: Response) {
  return vi.fn<typeof fetch>().mockResolvedValue(response);
}

const config = { apiKey: 'chave-de-teste', model: 'modelo-de-teste' };
const messages = [{ role: 'user' as const, content: 'Qual o prazo?' }];

describe('sseToText', () => {
  it('extrai o texto de cada linha e ignora o [DONE]', async () => {
    const stream = streamOf([
      sseLine('O prazo '),
      sseLine('é 10/03.'),
      'data: [DONE]\n\n',
    ]).pipeThrough(sseToText());

    expect(await readAll(stream)).toBe('O prazo é 10/03.');
  });

  it('junta uma linha que chegou partida em dois pedaços', async () => {
    const line = sseLine('inteiro');
    const stream = streamOf([line.slice(0, 15), line.slice(15)]).pipeThrough(sseToText());

    expect(await readAll(stream)).toBe('inteiro');
  });

  it('ignora linhas sem conteúdo, como a do papel do assistente', async () => {
    const roleOnly = `data: ${JSON.stringify({ choices: [{ delta: { role: 'assistant' } }] })}\n\n`;
    const stream = streamOf([': comentário\n\n', roleOnly, sseLine('ok')]).pipeThrough(sseToText());

    expect(await readAll(stream)).toBe('ok');
  });
});

describe('streamChat', () => {
  it('envia modelo, mensagens e chave, e devolve o texto em streaming', async () => {
    const fetchMock = fakeFetch(new Response(sseLine('Olá') + 'data: [DONE]\n\n'));

    const stream = await streamChat(messages, { ...config, fetch: fetchMock });

    expect(await readAll(stream)).toBe('Olá');
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer chave-de-teste');
    expect(JSON.parse(init?.body as string)).toMatchObject({
      model: 'modelo-de-teste',
      messages,
      stream: true,
    });
  });

  it('transforma o 429 do Groq no erro de limite gratuito', async () => {
    const fetchMock = fakeFetch(new Response('muitas requisições', { status: 429 }));

    const error = await streamChat(messages, { ...config, fetch: fetchMock }).catch((e) => e);

    expect(error).toBeInstanceOf(GroqError);
    expect(error).toMatchObject({
      status: 429,
      message: 'Limite gratuito do Groq atingido, tente novamente em instantes',
    });
  });

  it('trata chave inválida como Groq indisponível (503)', async () => {
    const fetchMock = fakeFetch(new Response('chave inválida', { status: 401 }));

    await expect(streamChat(messages, { ...config, fetch: fetchMock })).rejects.toMatchObject({
      status: 503,
      message: 'Groq indisponível',
    });
  });

  it('trata falha de rede como Groq indisponível (503)', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));

    await expect(streamChat(messages, { ...config, fetch: fetchMock })).rejects.toMatchObject({
      status: 503,
      message: 'Groq indisponível',
    });
  });
});

describe('completeChat', () => {
  it('devolve o texto da resposta, sem streaming', async () => {
    const doFetch = fakeFetch(
      Response.json({ choices: [{ message: { content: '  Qual é o prazo?  ' } }] }),
    );
    await expect(completeChat(messages, { ...config, fetch: doFetch })).resolves.toBe(
      'Qual é o prazo?',
    );
    const body = JSON.parse(String(doFetch.mock.calls[0][1]?.body));
    expect(body.stream).toBe(false);
  });

  it('pede pouco raciocínio aos modelos gpt-oss, e nada aos outros', async () => {
    const reply = () => Response.json({ choices: [{ message: { content: 'ok' } }] });
    const gptOss = vi.fn<typeof fetch>().mockImplementation(async () => reply());
    await completeChat(messages, { ...config, model: 'openai/gpt-oss-120b', fetch: gptOss });
    expect(JSON.parse(String(gptOss.mock.calls[0][1]?.body)).reasoning_effort).toBe('low');

    const other = vi.fn<typeof fetch>().mockImplementation(async () => reply());
    await completeChat(messages, { ...config, fetch: other });
    expect(JSON.parse(String(other.mock.calls[0][1]?.body))).not.toHaveProperty('reasoning_effort');
  });

  it('limite estourado vira GroqError 429', async () => {
    const doFetch = fakeFetch(new Response('{}', { status: 429 }));
    await expect(completeChat(messages, { ...config, fetch: doFetch })).rejects.toMatchObject({
      status: 429,
    });
  });
});
