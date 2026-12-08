'use client';

import type { DocumentItem, DocumentStatus } from './types';

// Lista dos documentos enviados: nome, páginas, status e data (RF04), com botão de excluir.
// Clicar no nome de um documento pronto filtra as perguntas só para ele (RF08).

type Props = {
  documents: DocumentItem[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onDelete: (document: DocumentItem) => void;
};

const STATUS: Record<DocumentStatus, { label: string; className: string }> = {
  PROCESSING: {
    label: 'Processando',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  READY: {
    label: 'Pronto',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
  ERROR: {
    label: 'Erro',
    className: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  },
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

function pages(count: number): string {
  return count === 1 ? '1 página' : `${count} páginas`;
}

export function DocumentList({ documents, selectedId, onSelect, onDelete }: Props) {
  if (documents.length === 0) {
    return (
      <p className="px-1 text-sm text-zinc-500">
        Nenhum documento ainda. Envie um PDF para começar.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {documents.map((document) => {
        const status = STATUS[document.status];
        const isSelected = document.id === selectedId;
        return (
          <li
            key={document.id}
            className={`rounded-lg border px-3 py-2 ${
              isSelected
                ? 'border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100'
                : 'border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              {document.status === 'READY' ? (
                <button
                  type="button"
                  onClick={() => onSelect(isSelected ? null : document.id)}
                  aria-pressed={isSelected}
                  title={
                    isSelected
                      ? 'Voltar a perguntar sobre todos'
                      : 'Perguntar só sobre este documento'
                  }
                  className="min-w-0 truncate text-left text-sm font-medium hover:underline"
                >
                  {document.name}
                </button>
              ) : (
                <p className="min-w-0 truncate text-sm font-medium" title={document.name}>
                  {document.name}
                </p>
              )}
              <button
                type="button"
                onClick={() => onDelete(document)}
                className="shrink-0 rounded px-1 text-xs text-zinc-400 hover:text-red-600 focus-visible:text-red-600"
                aria-label={`Excluir ${document.name}`}
              >
                Excluir
              </button>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
              <span className={`rounded-full px-2 py-0.5 font-medium ${status.className}`}>
                {document.status === 'PROCESSING' && (
                  <span className="mr-1 inline-block size-1.5 animate-pulse rounded-full bg-current align-middle" />
                )}
                {status.label}
              </span>
              {document.status === 'READY' && <span>{pages(document.pageCount)}</span>}
              <span>{dateFormat.format(new Date(document.createdAt))}</span>
              {isSelected && (
                <span className="font-medium text-zinc-900 dark:text-zinc-100">· Filtrando</span>
              )}
            </div>

            {document.status === 'ERROR' && document.errorMessage && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{document.errorMessage}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
