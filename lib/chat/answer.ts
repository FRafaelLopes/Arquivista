import { embedQuery } from '../ai/embeddings';
import { completeChat, streamChat } from '../ai/groq';
import { getEnv } from '../config/env';
import { getDb } from '../db/client';
import { searchSimilar, type SimilarChunk } from '../db/vector-store';
import { standaloneQuestion } from './followup';
import { buildMessages, formatCitation, NOT_FOUND_ANSWER, type Turn } from './prompt';

// Fluxo completo de uma pergunta: (se a conversa já tiver perguntas) reescrever
// a pergunta de forma completa → gerar o vetor dela → buscar os trechos parecidos
// → (se achar) pedir a resposta ao Groq em streaming, junto com a conversa.

// Fonte enviada ao navegador para listar abaixo da resposta (RF07).
export type Source = {
  number: number; // o mesmo [n] que o modelo usa na resposta
  chunkId: string; // para buscar o texto do trecho em /api/chunks/:id
  documentId: string;
  documentName: string;
  page: number;
  citation: string; // "edital.pdf, p. 12"
};

export type Answer = {
  sources: Source[];
  stream: ReadableStream<string>;
};

// As dependências podem ser trocadas nos testes, para não usar banco nem internet.
export type AnswerDeps = {
  embedQuery: typeof embedQuery;
  searchSimilar: typeof searchSimilar;
  streamChat: typeof streamChat;
  completeChat: typeof completeChat;
};

const defaultDeps: AnswerDeps = { embedQuery, searchSimilar, streamChat, completeChat };

export type AnswerOptions = {
  documentId?: string; // filtro por documento (RF08)
  history?: Turn[]; // perguntas anteriores da conversa, da mais antiga para a mais nova
};

function textStream(text: string): ReadableStream<string> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(text);
      controller.close();
    },
  });
}

// Alguns modelos citam com colchetes "largos" (【1】); padroniza para [1].
function normalizeCitations(): TransformStream<string, string> {
  return new TransformStream({
    transform(chunk, controller) {
      controller.enqueue(chunk.replaceAll('【', '[').replaceAll('】', ']'));
    },
  });
}

function toSource(chunk: SimilarChunk, index: number): Source {
  return {
    number: index + 1,
    chunkId: chunk.chunkId,
    documentId: chunk.documentId,
    documentName: chunk.documentName,
    page: chunk.page,
    citation: formatCitation(chunk),
  };
}

export async function answerQuestion(
  question: string,
  { documentId, history = [] }: AnswerOptions = {},
  deps: AnswerDeps = defaultDeps,
): Promise<Answer> {
  const env = getEnv();

  const searchQuestion = await standaloneQuestion(question, history, (messages) =>
    deps.completeChat(messages),
  );
  const embedding = await deps.embedQuery(searchQuestion);
  const chunks = await deps.searchSimilar(embedding, {
    topK: env.TOP_K,
    minSimilarity: env.MIN_SIMILARITY,
    documentId,
  });

  // Nenhum trecho parecido o bastante: responde direto, sem chamar o modelo (RF09).
  if (chunks.length === 0) return { sources: [], stream: textStream(NOT_FOUND_ANSWER) };

  const stream = await deps.streamChat(buildMessages(question, chunks, history));
  return { sources: chunks.map(toSource), stream: stream.pipeThrough(normalizeCitations()) };
}

// Texto completo de um trecho citado, para mostrar quando o usuário clica na fonte.
export function getSourceExcerpt(chunkId: string) {
  return getDb().chunk.findUnique({
    where: { id: chunkId },
    select: { id: true, page: true, content: true, document: { select: { name: true } } },
  });
}
