import { describe, expect, it, vi } from 'vitest';
import { rewriteMessages, standaloneQuestion } from '../lib/chat/followup';
import { historyMessages, HISTORY_TURNS, stripCitations } from '../lib/chat/prompt';

const history = [
  { question: 'Qual é a taxa de inscrição?', answer: 'A taxa é de R$ 85,00 [1] [3].' },
];

describe('stripCitations', () => {
  it('tira os [n] e o espaço antes da pontuação', () => {
    expect(stripCitations('O prazo é 10 de março [1][2], e a taxa R$ 85 [3].')).toBe(
      'O prazo é 10 de março, e a taxa R$ 85.',
    );
  });
});

describe('historyMessages', () => {
  it(`usa só as últimas ${HISTORY_TURNS} perguntas, alternando usuário e assistente`, () => {
    const turns = Array.from({ length: 5 }, (_, i) => ({ question: `p${i}`, answer: `r${i}` }));
    const messages = historyMessages(turns);

    expect(messages).toHaveLength(HISTORY_TURNS * 2);
    expect(messages[0]).toEqual({ role: 'user', content: 'p2' });
    expect(messages.at(-1)).toEqual({ role: 'assistant', content: 'r4' });
  });
});

describe('standaloneQuestion', () => {
  it('devolve a pergunta como veio quando não há conversa', async () => {
    const complete = vi.fn();
    await expect(standaloneQuestion('Quanto custa?', [], complete)).resolves.toBe('Quanto custa?');
    expect(complete).not.toHaveBeenCalled();
  });

  it('usa a pergunta reescrita, sem aspas', async () => {
    const complete = vi.fn().mockResolvedValue('"Qual é o prazo para pagar a taxa de inscrição?"');
    await expect(standaloneQuestion('E o prazo?', history, complete)).resolves.toBe(
      'Qual é o prazo para pagar a taxa de inscrição?',
    );
  });

  it('volta para a pergunta original se o modelo responder vazio', async () => {
    const complete = vi.fn().mockResolvedValue('  ');
    await expect(standaloneQuestion('E o prazo?', history, complete)).resolves.toBe('E o prazo?');
  });

  it('manda a conversa sem citações e a última pergunta', () => {
    const [, user] = rewriteMessages('E o prazo?', history);
    expect(user.content).toBe(
      'Conversa:\n\nUsuário: Qual é a taxa de inscrição?\nArquivista: A taxa é de R$ 85,00.\n\n' +
        'Última pergunta: E o prazo?',
    );
  });
});
