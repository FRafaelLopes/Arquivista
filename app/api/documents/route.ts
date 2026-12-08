import { after, connection } from 'next/server';
import {
  createDocument,
  InvalidUploadError,
  listDocuments,
  processDocument,
  readPdfUpload,
  type PdfUpload,
} from '@/lib/documents/ingest';

// POST /api/documents: recebe um PDF e começa a processá-lo.
// Responde na hora (status "processando"); a leitura do PDF continua depois,
// dentro do `after`, e a lista passa a mostrar "pronto" ou "erro" quando terminar.
export async function POST(request: Request) {
  let upload: PdfUpload;
  try {
    const form = await request.formData();
    upload = await readPdfUpload(form.get('file'));
  } catch (error) {
    const message =
      error instanceof InvalidUploadError
        ? error.message
        : 'Envie o PDF como multipart/form-data no campo "file"';
    return Response.json({ error: message }, { status: 400 });
  }

  const document = await createDocument(upload.name);
  after(() => processDocument(document.id, upload.data));

  return Response.json(document, { status: 201 });
}

// GET /api/documents: lista os documentos, do mais novo para o mais antigo.
export async function GET() {
  await connection(); // sempre consulta o banco na hora, sem guardar a lista em cache
  return Response.json(await listDocuments());
}
