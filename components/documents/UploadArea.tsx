'use client';

import { useRef, useState } from 'react';

// Área para enviar PDFs: clicar abre o seletor de arquivos; também dá para arrastar e soltar.
// Os arquivos são enviados um por vez para POST /api/documents.

type Props = {
  onUploaded: () => void; // avisa a tela para recarregar a lista
};

type UploadError = { file: string; message: string };

export function UploadArea({ onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [errors, setErrors] = useState<UploadError[]>([]);

  async function upload(files: File[]) {
    setErrors([]);
    for (const file of files) {
      setSending(file.name);
      const form = new FormData();
      form.append('file', file);
      try {
        const res = await fetch('/api/documents', { method: 'POST', body: form });
        if (!res.ok) {
          const { error } = await res.json();
          setErrors((list) => [...list, { file: file.name, message: error }]);
        }
      } catch {
        setErrors((list) => [...list, { file: file.name, message: 'Falha de conexão' }]);
      }
      onUploaded();
    }
    setSending(null);
  }

  function handleFiles(fileList: FileList | null) {
    if (fileList && fileList.length > 0 && !sending) void upload(Array.from(fileList));
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        disabled={sending !== null}
        className={`flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors disabled:cursor-wait ${
          dragging
            ? 'border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-800'
            : 'border-zinc-300 hover:border-zinc-500 dark:border-zinc-700 dark:hover:border-zinc-500'
        }`}
      >
        <span className="text-sm font-medium">
          {sending ? `Enviando ${sending}…` : 'Enviar PDFs'}
        </span>
        <span className="text-xs text-zinc-500">Clique ou arraste aqui · até 20 MB cada</span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        hidden
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = ''; // permite enviar o mesmo arquivo de novo
        }}
      />

      {errors.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs text-red-600 dark:text-red-400" role="alert">
          {errors.map((error, i) => (
            <li key={i}>
              <span className="font-medium">{error.file}:</span> {error.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
