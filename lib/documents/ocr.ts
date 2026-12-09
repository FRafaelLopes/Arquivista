import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createWorker } from 'tesseract.js';
import { renderPageAsImage } from 'unpdf';

// OCR: lê o texto de páginas escaneadas (que são só imagem).
// Cada página vira uma imagem e o Tesseract, que roda no próprio computador,
// reconhece as letras. Os dados do português (~2,5 MB) são baixados no primeiro uso
// e ficam guardados em node_modules/.cache/tesseract.

// Abaixo disso, a página é tratada como escaneada (às vezes só tem o número da página).
export const MIN_PAGE_TEXT = 30;

// Escala 2 deixa a imagem com resolução boa para o OCR sem ficar lenta demais.
const RENDER_SCALE = 2;

const CACHE_DIR = join(process.cwd(), 'node_modules', '.cache', 'tesseract');

type PdfSource = Parameters<typeof renderPageAsImage>[0];

// Números (a partir de 1) das páginas com pouco ou nenhum texto, que precisam de OCR.
export function pagesNeedingOcr(texts: string[]): number[] {
  return texts.flatMap((text, index) => (text.length < MIN_PAGE_TEXT ? [index + 1] : []));
}

// Devolve o texto reconhecido de cada página pedida, na mesma ordem.
export async function ocrPages(pdf: PdfSource, pageNumbers: number[]): Promise<string[]> {
  if (pageNumbers.length === 0) return [];

  mkdirSync(CACHE_DIR, { recursive: true }); // o Tesseract não cria a pasta sozinho
  const worker = await createWorker('por', undefined, { cachePath: CACHE_DIR });
  try {
    const texts: string[] = [];
    for (const pageNumber of pageNumbers) {
      const image = await renderPageAsImage(pdf, pageNumber, {
        canvasImport: () => import('@napi-rs/canvas'),
        scale: RENDER_SCALE,
      });
      const { data } = await worker.recognize(Buffer.from(image));
      texts.push(data.text);
    }
    return texts;
  } finally {
    await worker.terminate();
  }
}
