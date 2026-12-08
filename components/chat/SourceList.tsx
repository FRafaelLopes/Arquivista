'use client';

import { useState } from 'react';
import type { Source } from '@/lib/chat/answer';

// Fontes de uma resposta (RF07): "[1] edital.pdf, p. 3".
// Clicar numa fonte mostra o trecho do PDF de onde a informação veio.

type Excerpt = { status: 'loading' } | { status: 'error' } | { status: 'ok'; content: string };

type Props = {
  sources: Source[];
  open: number | null; // número da fonte aberta
  onToggle: (number: number) => void;
};

export function SourceList({ sources, open, onToggle }: Props) {
  const [excerpts, setExcerpts] = useState<Record<string, Excerpt>>({});

  async function load(source: Source) {
    if (excerpts[source.chunkId]?.status === 'ok') return;
    setExcerpts((all) => ({ ...all, [source.chunkId]: { status: 'loading' } }));
    try {
      const res = await fetch(`/api/chunks/${source.chunkId}`);
      if (!res.ok) throw new Error();
      const { content } = await res.json();
      setExcerpts((all) => ({ ...all, [source.chunkId]: { status: 'ok', content } }));
    } catch {
      setExcerpts((all) => ({ ...all, [source.chunkId]: { status: 'error' } }));
    }
  }

  function toggle(source: Source) {
    if (open !== source.number) void load(source);
    onToggle(source.number);
  }

  const opened = sources.find((source) => source.number === open);
  const excerpt = opened && excerpts[opened.chunkId];

  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs font-semibold tracking-wide text-zinc-500 uppercase">Fontes</p>
      <ul className="flex flex-wrap gap-1.5">
        {sources.map((source) => (
          <li key={source.number}>
            <button
              type="button"
              onClick={() => toggle(source)}
              aria-expanded={open === source.number}
              className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                open === source.number
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-300 hover:border-zinc-500 dark:border-zinc-700 dark:hover:border-zinc-500'
              }`}
            >
              <span className="font-semibold">[{source.number}]</span> {source.citation}
            </button>
          </li>
        ))}
      </ul>

      {opened && (
        <blockquote className="mt-2 rounded-md border-l-4 border-zinc-400 bg-zinc-100 px-3 py-2 text-sm text-zinc-700 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
          <p className="mb-1 text-xs font-medium text-zinc-500">
            Trecho [{opened.number}] · {opened.citation}
          </p>
          {!excerpt || excerpt.status === 'loading'
            ? 'Carregando trecho…'
            : excerpt.status === 'error'
              ? 'Trecho indisponível. O documento pode ter sido excluído.'
              : excerpt.content}
        </blockquote>
      )}
    </div>
  );
}
