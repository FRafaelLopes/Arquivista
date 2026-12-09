import { getDb } from '../db/client';
import type { Source } from './answer';
import type { Turn } from './prompt';

// Conversas salvas no banco: cada pergunta e a sua resposta viram uma Message.

const TITLE_MAX = 60;

export type SavedMessage = {
  id: string;
  question: string;
  answer: string;
  sources: Source[];
  scope: string | null;
};

// Título da conversa: a primeira pergunta, cortada em ~60 caracteres sem partir palavras.
export function conversationTitle(question: string): string {
  const text = question.replace(/\s+/g, ' ').trim();
  if (text.length <= TITLE_MAX) return text;
  const cut = text.slice(0, TITLE_MAX);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

// Deixa o texto passar sem mudança e, quando ele termina, entrega a resposta
// completa para `onDone` (usado para salvar a resposta depois do streaming).
export function collectText(
  onDone: (text: string) => Promise<void>,
): TransformStream<string, string> {
  let text = '';
  return new TransformStream({
    transform(chunk, controller) {
      text += chunk;
      controller.enqueue(chunk);
    },
    async flush() {
      try {
        await onDone(text);
      } catch (error) {
        // A resposta já foi mostrada; falhar ao salvar não deve quebrar a tela.
        console.error('Falha ao salvar a mensagem', error);
      }
    },
  });
}

export function createConversation(question: string) {
  return getDb().conversation.create({
    data: { title: conversationTitle(question) },
    select: { id: true },
  });
}

// Nome do documento filtrado, guardado junto da pergunta ("só em edital.pdf").
export async function scopeName(documentId: string | undefined): Promise<string | null> {
  if (!documentId) return null;
  const document = await getDb().document.findUnique({
    where: { id: documentId },
    select: { name: true },
  });
  return document?.name ?? null;
}

// As últimas perguntas e respostas da conversa, da mais antiga para a mais nova,
// para entender perguntas de acompanhamento ("e o valor?").
// Devolve null se a conversa não existir (uma consulta só ao banco, para as duas coisas).
export async function recentTurns(conversationId: string, count: number): Promise<Turn[] | null> {
  const conversation = await getDb().conversation.findUnique({
    where: { id: conversationId },
    select: {
      messages: {
        orderBy: { createdAt: 'desc' },
        take: count,
        select: { question: true, answer: true },
      },
    },
  });
  return conversation ? conversation.messages.reverse() : null;
}

export async function saveMessage(conversationId: string, message: Omit<SavedMessage, 'id'>) {
  const db = getDb();
  await db.$transaction([
    db.message.create({ data: { conversationId, ...message } }),
    // Atualiza a data, para a conversa subir para o topo da lista.
    db.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } }),
  ]);
}

export function listConversations() {
  return getDb().conversation.findMany({
    orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true, updatedAt: true },
  });
}

export async function getConversation(id: string) {
  const conversation = await getDb().conversation.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      messages: {
        orderBy: { createdAt: 'asc' },
        select: { id: true, question: true, answer: true, sources: true, scope: true },
      },
    },
  });
  if (!conversation) return null;
  return {
    ...conversation,
    messages: conversation.messages.map((message): SavedMessage => ({
      ...message,
      sources: message.sources as Source[],
    })),
  };
}

export async function deleteConversation(id: string): Promise<boolean> {
  const { count } = await getDb().conversation.deleteMany({ where: { id } });
  return count > 0;
}
