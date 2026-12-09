import { embedQuery } from './ai/embeddings';
import { getDb } from './db/client';

// Aquecimento: na primeira pergunta, carregar o modelo de embeddings (~5 s) e
// acordar o banco do Neon, que dorme quando fica parado (~2-3 s), deixava a
// resposta lenta. Fazendo isso assim que o servidor sobe, a primeira pergunta
// já encontra tudo pronto.
export async function warmUp(): Promise<void> {
  const started = Date.now();
  const results = await Promise.allSettled([
    embedQuery('aquecimento'),
    getDb().$queryRaw`SELECT 1`,
  ]);

  const failed = results.filter((result) => result.status === 'rejected');
  if (failed.length > 0) {
    // Não é grave: o que falhou é carregado de novo na primeira pergunta.
    console.warn('Aquecimento incompleto:', failed.map((r) => String(r.reason)).join('; '));
    return;
  }
  console.log(`✓ Modelo de embeddings e banco prontos em ${Date.now() - started} ms`);
}
