import { getEnv } from '../config/env';

// Gera a resposta pelo Groq, um serviço gratuito que roda modelos de IA na nuvem.
// A API do Groq segue o mesmo formato da OpenAI, então basta um `fetch`.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type GroqConfig = {
  apiKey: string;
  model: string;
  fetch?: typeof fetch; // trocável nos testes, para não chamar a internet
};

// Erro com o status HTTP que a rota de chat deve devolver ao navegador.
export class GroqError extends Error {
  constructor(
    message: string,
    readonly status: 429 | 503,
  ) {
    super(message);
    this.name = 'GroqError';
  }
}

const UNAVAILABLE = 'Groq indisponível';
const RATE_LIMITED = 'Limite gratuito do Groq atingido, tente novamente em instantes';

function configFromEnv(): GroqConfig {
  const env = getEnv();
  return { apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL };
}

// Faz o pedido ao Groq e transforma falhas em GroqError com o status certo.
async function postChat(body: object, config: GroqConfig): Promise<Response> {
  const doFetch = config.fetch ?? fetch;

  let response: Response;
  try {
    response = await doFetch(GROQ_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model: config.model, ...body }),
    });
  } catch {
    throw new GroqError(UNAVAILABLE, 503); // sem internet, DNS etc.
  }

  if (response.status === 429) throw new GroqError(RATE_LIMITED, 429);
  if (!response.ok) throw new GroqError(UNAVAILABLE, 503); // ex.: chave inválida
  return response;
}

// Envia as mensagens e devolve a resposta como um fluxo de texto, que chega
// aos pedaços enquanto o modelo escreve (streaming).
export async function streamChat(
  messages: ChatMessage[],
  config: GroqConfig = configFromEnv(),
): Promise<ReadableStream<string>> {
  const response = await postChat(
    {
      messages,
      stream: true,
      temperature: 0.2, // baixa: respostas mais fiéis aos trechos, menos "criativas"
    },
    config,
  );
  if (!response.body) throw new GroqError(UNAVAILABLE, 503);

  return response.body.pipeThrough(new TextDecoderStream()).pipeThrough(sseToText());
}

// Pede uma resposta curta de uma vez só, sem streaming (usada para reescrever perguntas).
export async function completeChat(
  messages: ChatMessage[],
  config: GroqConfig = configFromEnv(),
): Promise<string> {
  const response = await postChat(
    {
      messages,
      stream: false,
      temperature: 0,
      // Os modelos gpt-oss "pensam" antes de responder; para uma tarefa curta,
      // pensar pouco deixa a resposta mais rápida sem perder qualidade.
      ...(config.model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
    },
    config,
  );
  const body = await response.json().catch(() => null);
  const content = body?.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content.trim() : '';
}

// O Groq responde no formato SSE (Server-Sent Events): linhas como
//   data: {"choices":[{"delta":{"content":"Olá"}}]}
// terminando com `data: [DONE]`. Esta função extrai só o texto de cada linha.
// Uma linha pode chegar partida entre dois pedaços, por isso o `buffer`.
export function sseToText(): TransformStream<string, string> {
  let buffer = '';

  function handleLine(line: string, controller: TransformStreamDefaultController<string>) {
    if (!line.startsWith('data:')) return; // linhas vazias e comentários
    const data = line.slice('data:'.length).trim();
    if (data === '[DONE]') return;

    const content = JSON.parse(data)?.choices?.[0]?.delta?.content;
    if (typeof content === 'string' && content.length > 0) controller.enqueue(content);
  }

  return new TransformStream({
    transform(chunk, controller) {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? ''; // a última pode estar incompleta: guarda para depois
      for (const line of lines) handleLine(line, controller);
    },
    flush(controller) {
      handleLine(buffer, controller);
    },
  });
}
