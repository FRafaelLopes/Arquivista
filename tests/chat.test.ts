import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnswerDeps } from '../lib/chat/answer';
import { answerQuestion } from '../lib/chat/answer';
import { buildMessages, formatCitation, NOT_FOUND_ANSWER, SYSTEM_PROMPT } from '../lib/chat/prompt';
import type { SimilarChunk } from '../lib/db/vector-store';

// Troca os módulos de banco e de embeddings por versões vazias:
// os testes não usam banco, internet nem o modelo de IA.
vi.mock('../lib/db/client', () => ({ getDb: () => ({}) }));
vi.mock('../lib/ai/embeddings', () => ({ embedQuery: vi.fn(), embedDocuments: vi.fn() }));

beforeEach(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://teste');
  vi.stubEnv('GROQ_API_KEY', 'chave-de-teste');
});

function chunk(overrides: Partial<SimilarChunk> = {}): SimilarChunk {
  return {
    chunkId: 'c1',
    documentId: 'd1',
    documentName: 'edital.pdf',
    page: 3,
    content: 'A taxa de inscrição é de R$ 85,00.',
    similarity: 0.8,
    ...overrides,
  };
}

function streamOf(pieces: string[]): ReadableStream<string> {
  return new ReadableStream({
    start(controller) {
      for (const piece of pieces) controller.enqueue(piece);
      controller.close();
    },
  });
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

function fakeDeps(chunks: SimilarChunk[], answer: string[] = ['ok']) {
  return {
    embedQuery: vi.fn<AnswerDeps['embedQuery']>().mockResolvedValue([0.1, 0.2]),
    searchSimilar: vi.fn<AnswerDeps['searchSimilar']>().mockResolvedValue(chunks),
    streamChat: vi.fn<AnswerDeps['streamChat']>().mockResolvedValue(streamOf(answer)),
    completeChat: vi.fn<AnswerDeps['completeChat']>().mockResolvedValue(''),
  };
}

describe('montagem do prompt', () => {
  it('formata a citação como "nome.pdf, p. N"', () => {
    expect(formatCitation({ documentName: 'edital.pdf', page: 12 })).toBe('edital.pdf, p. 12');
  });

  it('numera os trechos a partir de [1], com nome e página, antes da pergunta', () => {
    const [system, user] = buildMessages('Quanto custa?', [
      chunk(),
      chunk({ documentName: 'manual.pdf', page: 1, content: 'Lave o jarro.' }),
    ]);

    expect(system).toEqual({ role: 'system', content: SYSTEM_PROMPT });
    expect(user.role).toBe('user');
    expect(user.content).toBe(
      'Trechos:\n\n' +
        '[1] (edital.pdf, p. 3)\nA taxa de inscrição é de R$ 85,00.\n\n' +
        '[2] (manual.pdf, p. 1)\nLave o jarro.\n\n' +
        'Pergunta: Quanto custa?',
    );
  });

  it('as regras pedem português, só os trechos, citação [n] e a frase de "não encontrei"', () => {
    expect(SYSTEM_PROMPT).toContain('português');
    expect(SYSTEM_PROMPT).toContain('somente as informações dos trechos');
    expect(SYSTEM_PROMPT).toContain('[2]');
    expect(SYSTEM_PROMPT).toContain(NOT_FOUND_ANSWER);
  });
});

describe('answerQuestion', () => {
  it('sem trecho parecido, responde "não encontrei" sem chamar o modelo', async () => {
    const deps = fakeDeps([]);

    const { sources, stream } = await answerQuestion('Qual a capital da França?', {}, deps);

    expect(await readAll(stream)).toBe('Não encontrei isso nos documentos enviados.');
    expect(sources).toEqual([]);
    expect(deps.streamChat).not.toHaveBeenCalled();
  });

  it('busca com os limites do .env e repassa o filtro por documento', async () => {
    const deps = fakeDeps([]);

    await answerQuestion('Pergunta', { documentId: 'd1' }, deps);

    expect(deps.searchSimilar).toHaveBeenCalledWith([0.1, 0.2], {
      topK: 5,
      minSimilarity: 0.35,
      documentId: 'd1',
    });
  });

  it('com trechos, devolve a resposta do modelo e as fontes numeradas', async () => {
    const deps = fakeDeps(
      [chunk(), chunk({ chunkId: 'c2', documentId: 'd2', documentName: 'manual.pdf', page: 1 })],
      ['A taxa é R$ 85,00 ', '[1].'],
    );

    const { sources, stream } = await answerQuestion('Quanto custa?', {}, deps);

    expect(await readAll(stream)).toBe('A taxa é R$ 85,00 [1].');
    expect(sources).toEqual([
      {
        number: 1,
        chunkId: 'c1',
        documentId: 'd1',
        documentName: 'edital.pdf',
        page: 3,
        citation: 'edital.pdf, p. 3',
      },
      {
        number: 2,
        chunkId: 'c2',
        documentId: 'd2',
        documentName: 'manual.pdf',
        page: 1,
        citation: 'manual.pdf, p. 1',
      },
    ]);
  });

  it('padroniza colchetes largos 【1】 para [1]', async () => {
    const deps = fakeDeps([chunk()], ['A taxa é R$ 85,00【', '1】.']);

    const { stream } = await answerQuestion('Quanto custa?', {}, deps);

    expect(await readAll(stream)).toBe('A taxa é R$ 85,00[1].');
  });
});

describe('perguntas de acompanhamento', () => {
  const history = [
    { question: 'Qual é a taxa de inscrição?', answer: 'A taxa é de R$ 85,00 [1].' },
  ];

  it('busca com a pergunta reescrita, mas responde à pergunta original com a conversa', async () => {
    const deps = fakeDeps([chunk()]);
    deps.completeChat.mockResolvedValue('Até quando posso pagar a taxa de inscrição?');

    await answerQuestion('E até quando pago?', { history }, deps);

    expect(deps.embedQuery).toHaveBeenCalledWith('Até quando posso pagar a taxa de inscrição?');
    const messages = deps.streamChat.mock.calls[0][0];
    expect(messages.map((message) => message.role)).toEqual([
      'system',
      'user',
      'assistant',
      'user',
    ]);
    expect(messages[2].content).toBe('A taxa é de R$ 85,00.'); // sem o [1] antigo
    expect(messages[3].content).toContain('Pergunta: E até quando pago?');
  });

  it('sem conversa anterior, não chama o modelo para reescrever', async () => {
    const deps = fakeDeps([chunk()]);
    await answerQuestion('Quanto custa?', {}, deps);

    expect(deps.completeChat).not.toHaveBeenCalled();
    expect(deps.embedQuery).toHaveBeenCalledWith('Quanto custa?');
  });
});
