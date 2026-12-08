// Formato de um documento como a API /api/documents devolve (datas chegam como texto).
export type DocumentStatus = 'PROCESSING' | 'READY' | 'ERROR';

export type DocumentItem = {
  id: string;
  name: string;
  pageCount: number;
  status: DocumentStatus;
  errorMessage: string | null;
  createdAt: string;
};
