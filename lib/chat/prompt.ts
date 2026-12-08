import type { ChatMessage } from '../ai/groq';

// Monta as mensagens enviadas ao modelo: as regras (mensagem de sistema)
// e, na mensagem do usuário, os trechos numerados seguidos da pergunta.

export const NOT_FOUND_ANSWER = 'Não encontrei isso nos documentos enviados.';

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
].join('\n');

export function buildMessages(question: string, sources: PromptSource[]): ChatMessage[] {
  const excerpts = sources
    .map((source, i) => `[${i + 1}] (${formatCitation(source)})\n${source.content}`)
    .join('\n\n');

  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `Trechos:\n\n${excerpts}\n\nPergunta: ${question}` },
  ];
}
