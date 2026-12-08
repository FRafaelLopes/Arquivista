'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { Source } from '@/lib/chat/answer';
import type { DocumentItem } from '../documents/types';
import { NOT_FOUND_ANSWER } from '@/lib/chat/prompt';
import { ask } from './ask';
import { SourceList } from './SourceList';

// Painel de conversa: campo da pergunta, respostas em streaming e fontes clicáveis.
// A conversa é salva no banco pelo servidor; ao abrir uma conversa salva, ela é carregada aqui.

type Message = {
  id: string;
  question: string;
  answer: string;
  sources: Source[];
  scope: string | null; // nome do documento filtrado, ou null para todos
  status: 'streaming' | 'done' | 'error';
  error?: string;
};

type Props = {
  documents: DocumentItem[]; // só os prontos
  selected: DocumentItem | null; // filtro por documento (RF08)
  onSelect: (id: string | null) => void;
  conversationId: string | null; // conversa aberta; null = nova
  onConversationChange: (id: string) => void; // o servidor criou a conversa
  onAnswered: () => void; // resposta salva: a lista de conversas pode ser atualizada
};

type SavedConversation = {
  messages: {
    id: string;
    question: string;
    answer: string;
    sources: Source[];
    scope: string | null;
  }[];
};

const CITATION = /\[(\d+)\]/g;

// Números citados no texto da resposta, como [1] e [3].
function citedNumbers(answer: string): Set<number> {
  return new Set(Array.from(answer.matchAll(CITATION), (match) => Number(match[1])));
}

// Mostra só as fontes que a resposta realmente usou. Se o modelo não citou
// nenhuma (e encontrou a resposta), mostra todas as que foram consultadas.
function visibleSources(message: Message): Source[] {
  if (message.answer.trim() === NOT_FOUND_ANSWER) return [];
  const cited = citedNumbers(message.answer);
  const used = message.sources.filter((source) => cited.has(source.number));
  return used.length > 0 || message.status === 'streaming' ? used : message.sources;
}

// Troca cada [n] do texto por um botão que abre a fonte correspondente.
function AnswerText({ message, onCite }: { message: Message; onCite: (number: number) => void }) {
  const numbers = new Set(message.sources.map((source) => source.number));
  const parts = message.answer.split(CITATION);

  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, i) => {
        const isCitation = i % 2 === 1; // o split deixa os números nas posições ímpares
        if (!isCitation) return part;
        const number = Number(part);
        if (!numbers.has(number)) return `[${part}]`;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onCite(number)}
            className="mx-0.5 rounded bg-zinc-200 px-1 align-baseline text-xs font-semibold text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            aria-label={`Ver fonte ${number}`}
          >
            {number}
          </button>
        );
      })}
      {message.status === 'streaming' && (
        <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-zinc-400 align-text-bottom" />
      )}
    </p>
  );
}

export function ChatPanel({
  documents,
  selected,
  onSelect,
  conversationId,
  onConversationChange,
  onAnswered,
}: Props) {
  const hasReadyDocuments = documents.length > 0;
  const [messages, setMessages] = useState<Message[]>([]);
  // A conversa que estava aberta quando o painel apareceu (o painel é recriado ao trocar).
  const [initialId] = useState(conversationId);
  const [loading, setLoading] = useState(initialId !== null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [openSource, setOpenSource] = useState<Record<string, number | null>>({});
  const bottomRef = useRef<HTMLDivElement>(null);
  const busy = messages.some((message) => message.status === 'streaming');

  // Acompanha a resposta enquanto ela é escrita.
  const lastAnswer = messages.at(-1)?.answer;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, lastAnswer]);

  // Carrega as mensagens de uma conversa salva.
  useEffect(() => {
    if (!initialId) return;
    let active = true;
    fetch(`/api/conversations/${initialId}`)
      .then((res) => (res.ok ? (res.json() as Promise<SavedConversation>) : Promise.reject()))
      .then((conversation) => {
        if (!active) return;
        setMessages(
          conversation.messages.map((message) => ({ ...message, status: 'done' as const })),
        );
      })
      .catch(() => active && setLoadError('Não foi possível carregar a conversa.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [initialId]);

  function update(id: string, change: (message: Message) => Partial<Message>) {
    setMessages((list) =>
      list.map((message) => (message.id === id ? { ...message, ...change(message) } : message)),
    );
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = question.trim();
    if (!text || busy || loading) return;

    const id = `local-${Date.now()}`;
    setMessages((list) => [
      ...list,
      {
        id,
        question: text,
        answer: '',
        sources: [],
        scope: selected?.name ?? null,
        status: 'streaming',
      },
    ]);
    setQuestion('');

    try {
      await ask(
        { question: text, documentId: selected?.id, conversationId: conversationId ?? undefined },
        {
          onStart: (info) => {
            update(id, () => ({ sources: info.sources }));
            if (info.conversationId && info.conversationId !== conversationId) {
              onConversationChange(info.conversationId);
            }
          },
          onText: (piece) => update(id, (message) => ({ answer: message.answer + piece })),
        },
      );
      update(id, () => ({ status: 'done' }));
      onAnswered();
    } catch (error) {
      update(id, () => ({ status: 'error', error: (error as Error).message }));
    }
  }

  // Enter envia; Shift + Enter quebra a linha.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  }

  function toggleSource(messageId: string, number: number) {
    setOpenSource((all) => ({ ...all, [messageId]: all[messageId] === number ? null : number }));
  }

  return (
    <section
      aria-label="Chat"
      className="flex min-h-[60vh] flex-col rounded-xl border border-zinc-200 lg:h-[calc(100dvh-8.5rem)] dark:border-zinc-800"
    >
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {loading && <p className="text-center text-sm text-zinc-500">Carregando conversa…</p>}
        {loadError && (
          <p className="text-center text-sm text-red-600 dark:text-red-400" role="alert">
            {loadError}
          </p>
        )}

        {!loading && !loadError && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-zinc-500">
            <p className="text-base font-medium text-zinc-700 dark:text-zinc-300">
              {hasReadyDocuments ? 'Faça uma pergunta' : 'Envie um PDF para começar'}
            </p>
            <p>
              {hasReadyDocuments
                ? 'Ex.: "Qual é o prazo de inscrição?" A resposta vem com o documento e a página.'
                : 'Depois que ele aparecer como "Pronto", é só perguntar.'}
            </p>
          </div>
        )}

        {messages.map((message) => (
          <article key={message.id} className="space-y-3">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-zinc-900 px-4 py-2 text-sm whitespace-pre-wrap text-white dark:bg-zinc-100 dark:text-zinc-900">
              {message.question}
            </p>
            {message.scope && (
              <p className="-mt-2 text-right text-xs text-zinc-500">só em {message.scope}</p>
            )}

            <div className="max-w-[95%] text-sm leading-relaxed">
              {message.status === 'error' ? (
                <p className="text-red-600 dark:text-red-400" role="alert">
                  {message.error}
                </p>
              ) : message.answer === '' ? (
                <p className="text-zinc-500">Procurando nos documentos…</p>
              ) : (
                <AnswerText
                  message={message}
                  onCite={(number) => toggleSource(message.id, number)}
                />
              )}

              {visibleSources(message).length > 0 && (
                <SourceList
                  sources={visibleSources(message)}
                  open={openSource[message.id] ?? null}
                  onToggle={(number) => toggleSource(message.id, number)}
                />
              )}
            </div>
          </article>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="border-t border-zinc-200 p-3 dark:border-zinc-800">
        {hasReadyDocuments && (
          <label className="mb-2 flex items-center gap-2 text-xs text-zinc-500">
            Perguntar sobre
            <select
              value={selected?.id ?? ''}
              onChange={(event) => onSelect(event.target.value || null)}
              className="max-w-xs truncate rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-xs text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
            >
              <option value="">Todos os documentos</option>
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pergunte algo sobre os seus documentos…"
            rows={2}
            maxLength={1000}
            className="flex-1 resize-none rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          />
          <button
            type="submit"
            disabled={busy || loading || question.trim() === ''}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Perguntar
          </button>
        </div>
      </form>
    </section>
  );
}
