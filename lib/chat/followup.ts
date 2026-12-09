import type { ChatMessage } from '../ai/groq';
import { HISTORY_TURNS, stripCitations, type Turn } from './prompt';

// Perguntas de acompanhamento, como "e o valor?" ou "e na página seguinte?".
// Sozinhas, elas não dizem o que procurar nos documentos. Por isso, quando a conversa
// já tem perguntas, o modelo reescreve a nova como uma pergunta completa
// ("Qual é o valor da taxa de inscrição?"), e é essa versão que vai para a busca.

const QUESTION_MAX = 1000;

export const REWRITE_PROMPT = [
  'Você reescreve perguntas de acompanhamento de uma conversa sobre documentos PDF.',
  'Transforme a última pergunta do usuário numa pergunta completa, que dê para entender sem a conversa, em português.',
  'Troque palavras como "isso", "ele" e "e o valor?" pelo assunto da conversa.',
  'Se a pergunta já for completa, devolva igual.',
  'Responda só com a pergunta, sem explicação e sem aspas.',
].join('\n');

export function rewriteMessages(question: string, history: Turn[]): ChatMessage[] {
  const conversation = history
    .slice(-HISTORY_TURNS)
    .map((turn) => `Usuário: ${turn.question}\nArquivista: ${stripCitations(turn.answer)}`)
    .join('\n\n');

  return [
    { role: 'system', content: REWRITE_PROMPT },
    { role: 'user', content: `Conversa:\n\n${conversation}\n\nÚltima pergunta: ${question}` },
  ];
}

// A pergunta usada na busca. Sem conversa anterior, é a própria pergunta.
export async function standaloneQuestion(
  question: string,
  history: Turn[],
  complete: (messages: ChatMessage[]) => Promise<string>,
): Promise<string> {
  if (history.length === 0) return question;

  const rewritten = (await complete(rewriteMessages(question, history)))
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();

  // Resposta vazia ou estranha: busca com a pergunta original mesmo.
  return rewritten.length > 0 && rewritten.length <= QUESTION_MAX ? rewritten : question;
}
