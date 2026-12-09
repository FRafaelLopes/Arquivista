// Roda uma vez quando o servidor do Next.js inicia.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  // No `next build` não há perguntas para responder: não vale baixar nem carregar o modelo.
  if (process.env.NEXT_PHASE === 'phase-production-build') return;

  const { warmUp } = await import('./lib/warmup');
  void warmUp(); // em segundo plano: o servidor não espera o aquecimento terminar
}
