'use client';

// Conversas salvas: clicar abre a conversa; "Nova conversa" começa do zero.

export type ConversationItem = {
  id: string;
  title: string;
  updatedAt: string;
};

type Props = {
  conversations: ConversationItem[];
  activeId: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDelete: (conversation: ConversationItem) => void;
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function ConversationList({ conversations, activeId, onOpen, onNew, onDelete }: Props) {
  return (
    <section aria-labelledby="conversas">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 id="conversas" className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
          Conversas
        </h2>
        <button
          type="button"
          onClick={onNew}
          disabled={activeId === null}
          className="rounded-md border border-zinc-300 px-2 py-0.5 text-xs hover:border-zinc-500 disabled:opacity-40 dark:border-zinc-700 dark:hover:border-zinc-500"
        >
          + Nova conversa
        </button>
      </div>

      {conversations.length === 0 ? (
        <p className="px-1 text-sm text-zinc-500">
          As conversas ficam salvas aqui depois da primeira pergunta.
        </p>
      ) : (
        <ul className="max-h-72 space-y-1 overflow-y-auto">
          {conversations.map((conversation) => {
            const isActive = conversation.id === activeId;
            return (
              <li
                key={conversation.id}
                className={`flex items-start justify-between gap-2 rounded-lg px-3 py-2 ${
                  isActive
                    ? 'bg-zinc-200 dark:bg-zinc-800'
                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpen(conversation.id)}
                  aria-current={isActive ? 'true' : undefined}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block truncate text-sm font-medium">{conversation.title}</span>
                  <span className="text-xs text-zinc-500">
                    {dateFormat.format(new Date(conversation.updatedAt))}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(conversation)}
                  className="shrink-0 rounded px-1 text-xs text-zinc-400 hover:text-red-600 focus-visible:text-red-600"
                  aria-label={`Excluir conversa ${conversation.title}`}
                >
                  Excluir
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
