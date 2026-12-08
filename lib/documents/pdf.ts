import { extractText, getDocumentProxy } from 'unpdf';

// Lê um PDF e devolve o texto de cada página, guardando o número da página
// para poder citar a fonte depois ("edital.pdf, p. 12").

export type PdfPage = {
  page: number; // começa em 1, como no leitor de PDF
  text: string;
};

export type ExtractedPdf = {
  pageCount: number;
  pages: PdfPage[]; // só as páginas que têm texto
};

// PDF escaneado (só imagem) não tem texto para extrair: precisaria de OCR (RF03).
export class PdfWithoutTextError extends Error {
  constructor() {
    super('PDF sem texto extraível');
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

  const pages = text
    .map((pageText, index) => ({ page: index + 1, text: cleanText(pageText) }))
    .filter((page) => page.text.length > 0);

  if (pages.length === 0) throw new PdfWithoutTextError();

  return { pageCount: totalPages, pages };
}
