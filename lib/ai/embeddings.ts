import {
  AutoModel,
  AutoTokenizer,
  type PreTrainedModel,
  type PreTrainedTokenizer,
  type Tensor,
} from '@huggingface/transformers';

// Embedding = transformar um texto em uma lista de números (vetor).
// Textos com significado parecido viram vetores próximos, e é isso que a busca usa.
//
// Modelo: EmbeddingGemma (Google), multilíngue, bom em português.
// Ele roda aqui mesmo, no servidor Next.js; na primeira vez é baixado
// (cerca de 300 MB) e depois fica em cache.
//
// Modelo, prefixos e dimensões andam juntos e precisam bater com o banco:
// trocar o modelo exige reprocessar todos os PDFs já enviados.

const MODEL_ID = 'onnx-community/embeddinggemma-300m-ONNX';

export const EMBEDDING_DIMENSIONS = 768; // precisa bater com vector(768) no schema.prisma

// O modelo pede um prefixo dizendo se o texto é uma pergunta ou um trecho guardado.
// Sem isso, a qualidade da busca cai.
const QUERY_PREFIX = 'task: search result | query: ';
const DOCUMENT_PREFIX = 'title: none | text: ';

// Quantos trechos processar de uma vez: lotes menores usam menos memória.
const BATCH_SIZE = 16;

type Embedder = { tokenizer: PreTrainedTokenizer; model: PreTrainedModel };

// Carregar o modelo é lento, então ele é carregado uma vez só e reaproveitado.
// Guardar em globalThis evita recarregar a cada mudança de código em desenvolvimento.
const globalForEmbeddings = globalThis as unknown as { embedder?: Promise<Embedder> };

async function loadEmbedder(): Promise<Embedder> {
  const [tokenizer, model] = await Promise.all([
    AutoTokenizer.from_pretrained(MODEL_ID),
    // q8: versão "quantizada", menor e mais rápida, com perda mínima de qualidade
    AutoModel.from_pretrained(MODEL_ID, { dtype: 'q8' }),
  ]);
  return { tokenizer, model };
}

function getEmbedder(): Promise<Embedder> {
  globalForEmbeddings.embedder ??= loadEmbedder();
  return globalForEmbeddings.embedder;
}

async function embed(texts: string[]): Promise<number[][]> {
  const { tokenizer, model } = await getEmbedder();
  const vectors: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const inputs = tokenizer(texts.slice(i, i + BATCH_SIZE), { padding: true, truncation: true });
    // `sentence_embedding` já vem pronto: um vetor por texto, com tamanho 1
    // (normalizado), como a distância de cosseno espera.
    const { sentence_embedding } = (await model(inputs)) as { sentence_embedding: Tensor };
    vectors.push(...(sentence_embedding.tolist() as number[][]));
  }

  return vectors;
}

// Para os trechos dos PDFs, na hora de salvar no banco.
export function embedDocuments(texts: string[]): Promise<number[][]> {
  return embed(texts.map((text) => DOCUMENT_PREFIX + text));
}

// Para a pergunta do usuário, na hora de buscar.
export async function embedQuery(question: string): Promise<number[]> {
  const [vector] = await embed([QUERY_PREFIX + question]);
  return vector;
}
