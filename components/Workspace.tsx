'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChatPanel } from './chat/ChatPanel';
import { ConversationList, type ConversationItem } from './chat/ConversationList';
import { DocumentList } from './documents/DocumentList';
import type { DocumentItem } from './documents/types';
import { UploadArea } from './documents/UploadArea';

// Área de trabalho: guarda as listas de documentos e de conversas e liga a coluna da esquerda ao chat.

const POLL_INTERVAL_MS = 2000;

// Busca a lista na API; devolve null se der erro.
async function fetchDocuments(): Promise<DocumentItem[] | null> {
  try {
    const res = await fetch('/api/documents', { cache: 'no-store' });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function fetchConversations(): Promise<ConversationItem[] | null> {
  try {
    const res = await fetch('/api/conversations', { cache: 'no-store' });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export function Workspace() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  // Muda só quando o usuário troca de conversa, para recriar o painel do chat do zero.
  const [chatKey, setChatKey] = useState(0);

  const applyResult = useCallback((result: DocumentItem[] | null) => {
    if (result) setDocuments(result);
    setLoadError(result ? null : 'Não foi possível carregar os documentos.');
  }, []);

  const refresh = useCallback(() => fetchDocuments().then(applyResult), [applyResult]);

  const refreshConversations = useCallback(
    () => fetchConversations().then((result) => result && setConversations(result)),
    [],
  );

  // Carrega as listas assim que a tela abre.
  useEffect(() => {
    let active = true;
    fetchDocuments().then((result) => active && applyResult(result));
    fetchConversations().then((result) => active && result && setConversations(result));
    return () => {
      active = false;
    };
  }, [applyResult]);

  // Enquanto algum PDF está sendo processado, confere a lista a cada 2 s,
  // para o status mudar sozinho de "Processando" para "Pronto" ou "Erro".
  const processing = documents.some((document) => document.status === 'PROCESSING');
  useEffect(() => {
    if (!processing) return;
    const timer = setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [processing, refresh]);

  // Documento escolhido para filtrar as perguntas (RF08). Só vale se ainda existir e estiver pronto.
  const readyDocuments = documents.filter((document) => document.status === 'READY');
  const selected = readyDocuments.find((document) => document.id === selectedId) ?? null;

  async function handleDelete(document: DocumentItem) {
    if (!window.confirm(`Excluir "${document.name}"? Os trechos dele também serão apagados.`)) {
      return;
    }
    const res = await fetch(`/api/documents/${document.id}`, { method: 'DELETE' });
    if (res.ok || res.status === 404) {
      setDocuments((list) => list.filter((item) => item.id !== document.id));
    } else {
      setLoadError('Não foi possível excluir o documento.');
    }
  }

  function openConversation(id: string | null) {
    setConversationId(id);
    setChatKey((key) => key + 1);
  }

  async function handleDeleteConversation(conversation: ConversationItem) {
    if (!window.confirm(`Excluir a conversa "${conversation.title}"?`)) return;
    const res = await fetch(`/api/conversations/${conversation.id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 404) {
      setLoadError('Não foi possível excluir a conversa.');
      return;
    }
    setConversations((list) => list.filter((item) => item.id !== conversation.id));
    if (conversation.id === conversationId) openConversation(null);
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 pb-6 lg:grid-cols-[340px_1fr]">
      <aside className="flex flex-col gap-4">
        <UploadArea onUploaded={() => void refresh()} />
        <section aria-labelledby="documentos">
          <h2
            id="documentos"
            className="mb-2 px-1 text-xs font-semibold tracking-wide text-zinc-500 uppercase"
          >
            Documentos
          </h2>
          {loadError && (
            <p className="mb-2 px-1 text-sm text-red-600 dark:text-red-400" role="alert">
              {loadError}
            </p>
          )}
          <DocumentList
            documents={documents}
            selectedId={selected?.id ?? null}
            onSelect={setSelectedId}
            onDelete={handleDelete}
          />
        </section>
        <ConversationList
          conversations={conversations}
          activeId={conversationId}
          onOpen={(id) => id !== conversationId && openConversation(id)}
          onNew={() => openConversation(null)}
          onDelete={handleDeleteConversation}
        />
      </aside>
      <ChatPanel
        key={chatKey}
        documents={readyDocuments}
        selected={selected}
        onSelect={setSelectedId}
        conversationId={conversationId}
        onConversationChange={setConversationId}
        onAnswered={() => void refreshConversations()}
      />
    </div>
  );
}
