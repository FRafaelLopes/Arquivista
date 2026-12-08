import type { PdfPage } from './pdf';

// Divide o texto das páginas em trechos menores. A busca compara a pergunta
// com cada trecho: trechos curtos e focados dão resultados mais precisos.
//
// A sobreposição repete o fim de um trecho no começo do próximo, para que uma
// frase que caiu na "emenda" entre dois trechos não se perca.
//
// Cada trecho fica dentro de uma única página, assim a citação ("p. 12") é exata.

export type TextChunk = {
  page: number;
  content: string;
};

export type ChunkOptions = {
  size: number; // tamanho máximo de cada trecho, em caracteres
  overlap: number; // quantos caracteres repetir do trecho anterior
};

export function splitText(text: string, { size, overlap }: ChunkOptions): string[] {
  if (overlap >= size) throw new Error('A sobreposição precisa ser menor que o tamanho do trecho');

  const clean = text.trim();
  if (clean.length === 0) return [];

  const pieces: string[] = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);

    // Evita cortar uma palavra no meio: volta até o último espaço,
    // desde que isso não encolha o trecho para menos da metade.
    if (end < clean.length) {
      const lastSpace = clean.lastIndexOf(' ', end);
      if (lastSpace > start + size / 2) end = lastSpace;
    }

    pieces.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;

    // O próximo trecho começa `overlap` caracteres antes do fim deste,
    // ajustado para o início de uma palavra.
    let next = end - overlap;
    if (next > 0 && clean[next - 1] !== ' ') {
      const nextSpace = clean.indexOf(' ', next);
      if (nextSpace !== -1 && nextSpace < end) next = nextSpace + 1;
    }
    start = Math.max(next, start + 1); // garante que sempre anda para frente
  }

  return pieces;
}

export function chunkPages(pages: PdfPage[], options: ChunkOptions): TextChunk[] {
  return pages.flatMap((page) =>
    splitText(page.text, options).map((content) => ({ page: page.page, content })),
  );
}
