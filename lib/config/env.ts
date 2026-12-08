import { z } from 'zod';

// Descreve todas as variáveis que o projeto lê do .env.
// Números chegam como texto ("1000"); `z.coerce.number()` converte para número.
const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .startsWith('postgres', 'deve ser a URL do Neon, começando com postgresql://'),
  GROQ_API_KEY: z.string().min(1, 'crie uma chave gratuita em https://console.groq.com'),
  GROQ_MODEL: z.string().min(1).default('llama-3.3-70b-versatile'),
  EMBED_MODEL: z.string().min(1).default('nomic-ai/nomic-embed-text-v1.5'),
  CHUNK_SIZE: z.coerce.number().int().positive().default(1000),
  CHUNK_OVERLAP: z.coerce.number().int().nonnegative().default(200),
  TOP_K: z.coerce.number().int().positive().default(5),
  MIN_SIMILARITY: z.coerce.number().min(0).max(1).default(0.5),
  MAX_FILE_MB: z.coerce.number().positive().default(20),
});

export type Env = z.infer<typeof envSchema>;

// Valida um objeto de variáveis. Separada de `getEnv` para poder ser testada.
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Variáveis de ambiente inválidas no .env:\n${problems}`);
  }
  return result.data;
}

let cached: Env | undefined;

// Lê o .env só na primeira vez que alguém precisa dele, e guarda o resultado.
// Ler "sob demanda" evita quebrar partes do app que não usam essas variáveis.
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
