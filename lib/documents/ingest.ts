import { z } from 'zod';
import { embedDocuments } from '../ai/embeddings';
import { getEnv } from '../config/env';
import { getDb } from '../db/client';
import { insertChunks } from '../db/vector-store';
import { chunkPages } from './chunker';
import { extractPages, PdfWithoutTextError } from './pdf';

// Fluxo completo de um PDF enviado: validar → criar o documento →
// extrair texto → dividir em trechos → gerar embeddings → salvar.

// Erro de envio que deve voltar ao navegador como 400, com a mensagem em português.
export class InvalidUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidUploadError';
  }
}

function uploadSchema(maxFileMb: number) {
  return z
    .instanceof(File, { message: 'Envie o PDF no campo "file"' })
    .refine((file) => file.size > 0, 'O arquivo está vazio')
    .refine(
      (file) => file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf',
      'O arquivo precisa ser um PDF',
    )
    .refine((file) => file.size <= maxFileMb * 1024 * 1024, `O PDF passa de ${maxFileMb} MB`);
}

// Todo PDF começa com os bytes "%PDF-". Isso pega arquivos renomeados para .pdf.
function looksLikePdf(data: Uint8Array): boolean {
  return new TextDecoder().decode(data.subarray(0, 5)) === '%PDF-';
}

export type PdfUpload = { name: string; data: Uint8Array };

// Valida o campo "file" do formulário (RF02) e lê o conteúdo do arquivo.
export async function readPdfUpload(value: unknown): Promise<PdfUpload> {
  const result = uploadSchema(getEnv().MAX_FILE_MB).safeParse(value);
  if (!result.success) throw new InvalidUploadError(result.error.issues[0].message);

  const data = new Uint8Array(await result.data.arrayBuffer());
  if (!looksLikePdf(data)) throw new InvalidUploadError('O arquivo não é um PDF válido');

  return { name: result.data.name, data };
}

export function createDocument(name: string) {
  return getDb().document.create({ data: { name } }); // começa com status PROCESSING
}

// Roda depois que o navegador já recebeu a resposta, por isso não lança erros:
// qualquer falha vira status ERROR com uma mensagem para mostrar na lista.
export async function processDocument(documentId: string, data: Uint8Array): Promise<void> {
  const env = getEnv();

  try {
    const { pageCount, pages } = await extractPages(data);
    const chunks = chunkPages(pages, { size: env.CHUNK_SIZE, overlap: env.CHUNK_OVERLAP });
    const embeddings = await embedDocuments(chunks.map((chunk) => chunk.content));

    await insertChunks(
      documentId,
      chunks.map((chunk, i) => ({ ...chunk, embedding: embeddings[i] })),
    );
    await getDb().document.update({
      where: { id: documentId },
      data: { status: 'READY', pageCount },
    });
  } catch (error) {
    const message =
      error instanceof PdfWithoutTextError ? error.message : 'Não foi possível processar o PDF';
    if (!(error instanceof PdfWithoutTextError)) console.error('Falha ao processar PDF', error);

    // updateMany não reclama se o documento foi excluído no meio do processamento.
    await getDb()
      .document.updateMany({
        where: { id: documentId },
        data: { status: 'ERROR', errorMessage: message },
      })
      .catch((dbError) => console.error('Falha ao marcar documento com erro', dbError));
  }
}

export function listDocuments() {
  return getDb().document.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      pageCount: true,
      status: true,
      errorMessage: true,
      createdAt: true,
    },
  });
}

// Os trechos somem junto, pelo onDelete: Cascade do schema (RF05).
// Devolve false se o documento não existia.
export async function deleteDocument(id: string): Promise<boolean> {
  const { count } = await getDb().document.deleteMany({ where: { id } });
  return count > 0;
}
