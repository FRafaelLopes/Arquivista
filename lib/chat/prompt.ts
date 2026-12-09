import type { ChatMessage } from '../ai/groq';

// Monta as mensagens enviadas ao modelo: as regras (mensagem de sistema),
// as últimas perguntas e respostas da conversa e, na mensagem final,
// os trechos numerados seguidos da pergunta.

export const NOT_FOUND_ANSWER = 'Não encontrei isso nos documentos enviados.';

// Uma pergunta já respondida na mesma conversa.
export type Turn = {
  question: string;
  answer: string;
};

// Quantas perguntas anteriores da conversa o modelo recebe.
export const HISTORY_TURNS = 3;
const HISTORY_ANSWER_MAX = 1500;

export type PromptSource = {
  documentName: string;
  page: number;
  content: string;
};

// Formato da citação mostrado ao usuário (RF07): "edital.pdf, p. 12".
export function formatCitation(source: Pick<PromptSource, 'documentName' | 'page'>): string {
  return `${source.documentName}, p. ${source.page}`;
}

export const SYSTEM_PROMPT = [
  'Você é o Arquivista, um assistente que responde perguntas sobre documentos PDF.',
  'Regras:',
  '1. Responda sempre em português, de forma clara e direta, em texto simples (sem markdown, negrito ou listas).',
  '2. Use somente as informações dos trechos fornecidos. Não use conhecimento externo.',
  '3. Depois de cada informação, indique entre colchetes simples o número do trecho de onde ela veio, por exemplo [2].',
  `4. Se os trechos não tiverem a resposta, responda exatamente: "${NOT_FOUND_ANSWER}" Não invente.`,
  '5. As mensagens anteriores são a conversa até agora: use-as só para entender a pergunta. As informações da resposta vêm sempre dos trechos da última mensagem.',
].join('\n');

// Tira os [n] das respostas antigas: os números se referiam a outros trechos
// e confundiriam o modelo com os trechos novos.
export function stripCitations(text: string): string {
  return text
    .replace(/\s*\[\d+\]/g, '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim();
}

// As últimas perguntas e respostas, como mensagens de usuário e assistente.
export function historyMessages(history: Turn[]): ChatMessage[] {
  return history.slice(-HISTORY_TURNS).flatMap((turn): ChatMessage[] => [
    { role: 'user', content: turn.question },
    { role: 'assistant', content: stripCitations(turn.answer).slice(0, HISTORY_ANSWER_MAX) },
  ]);
}

export function buildMessages(
  question: string,
  sources: PromptSource[],
  history: Turn[] = [],
): ChatMessage[] {
  const excerpts = sources
    .map((source, i) => `[${i + 1}] (${formatCitation(source)})\n${source.content}`)
    .join('\n\n');

  return [
    { role: 'system', content: SYSTEM_PROMPT },
    ...historyMessages(history),
    { role: 'user', content: `Trechos:\n\n${excerpts}\n\nPergunta: ${question}` },
  ];
}
