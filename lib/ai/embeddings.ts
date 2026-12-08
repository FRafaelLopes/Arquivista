import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';
import { getEnv } from '../config/env';

// Embedding = transformar um texto em uma lista de números (vetor).
// Textos com significado parecido viram vetores próximos, e é isso que a busca usa.
// O modelo roda aqui mesmo, no servidor Next.js; na primeira vez ele é baixado
// (cerca de 140 MB) e depois fica em cache.

export const EMBEDDING_DIMENSIONS = 768; // precisa bater com vector(768) no schema.prisma

// O nomic-embed-text pede um prefixo dizendo se o texto é um trecho guardado
// ou uma pergunta. Sem isso, a qualidade da busca cai.
const DOCUMENT_PREFIX = 'search_document: ';
const QUERY_PREFIX = 'search_query: ';

// Quantos trechos processar de uma vez: lotes menores usam menos memória.
const BATCH_SIZE = 16;

// Carregar o modelo é lento, então ele é carregado uma vez só e reaproveitado.
// Guardar em globalThis evita recarregar a cada mudança de código em desenvolvimento.
const globalForEmbeddings = globalThis as unknown as {
  extractor?: Promise<FeatureExtractionPipeline>;
};

function getExtractor(): Promise<FeatureExtractionPipeline> {
  globalForEmbeddings.extractor ??= pipeline('feature-extraction', getEnv().EMBED_MODEL, {
    dtype: 'q8', // versão "quantizada": menor e mais rápida, com perda mínima de qualidade
  });
  return globalForEmbeddings.extractor;
}

async function embed(texts: string[]): Promise<number[][]> {
  const extractor = await getExtractor();
  const vectors: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    // pooling 'mean' junta os vetores de cada palavra em um só;
    // normalize deixa todos com tamanho 1, como a distância de cosseno espera.
    const output = await extractor(batch, { pooling: 'mean', normalize: true });
    vectors.push(...(output.tolist() as number[][]));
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
