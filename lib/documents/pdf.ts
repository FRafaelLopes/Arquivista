import { extractText, getDocumentProxy } from 'unpdf';
import { ocrPages, pagesNeedingOcr } from './ocr';

// Lê um PDF e devolve o texto de cada página, guardando o número da página
// para poder citar a fonte depois ("edital.pdf, p. 12").
// Páginas escaneadas (só imagem) são lidas com OCR.

export type PdfPage = {
  page: number; // começa em 1, como no leitor de PDF
  text: string;
};

export type ExtractedPdf = {
  pageCount: number;
  pages: PdfPage[]; // só as páginas que têm texto
};

// Nem o texto do PDF nem o OCR encontraram nada legível (RF03).
export class PdfWithoutTextError extends Error {
  constructor() {
    super('PDF sem texto legível');
    this.name = 'PdfWithoutTextError';
  }
}

// Junta espaços e quebras de linha repetidos, que o PDF costuma ter de sobra.
function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export async function extractPages(data: Uint8Array): Promise<ExtractedPdf> {
  const pdf = await getDocumentProxy(data);
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  const texts = text.map(cleanText);

  // Páginas sem texto (ou quase): tenta o OCR e fica com o que tiver mais texto.
  const scanned = pagesNeedingOcr(texts);
  const recognized = await ocrPages(pdf, scanned);
  scanned.forEach((page, i) => {
    const ocrText = cleanText(recognized[i]);
    if (ocrText.length > texts[page - 1].length) texts[page - 1] = ocrText;
  });

  const pages = texts
    .map((pageText, index) => ({ page: index + 1, text: pageText }))
    .filter((page) => page.text.length > 0);

  if (pages.length === 0) throw new PdfWithoutTextError();

  return { pageCount: totalPages, pages };
}
