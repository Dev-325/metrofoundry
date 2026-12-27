import type { ApiConfig } from './types.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export function normalizeChatCompletionsUrl(rawBaseUrl: string): string {
  let cleaned = (rawBaseUrl || '').trim();
  if (!cleaned) {
    throw new Error('API Base URL is required. Open API Config to set your endpoint.');
  }
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  // Strip trailing slashes
  cleaned = cleaned.replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(cleaned)) {
    return cleaned;
  }
  return `${cleaned}/chat/completions`;
}

export async function callLLM(
  config: ApiConfig,
  messages: ChatMessage[],
  options: {
    signal?: AbortSignal;
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
  } = {}
): Promise<{ content: string; reasoning?: string }> {
  const endpoint = normalizeChatCompletionsUrl(config.baseUrl);
  const model = (config.model || '').trim();
  if (!model) {
    throw new Error('Model name is required. Open API Config to set your model.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const key = (config.apiKey || '').trim();
  if (key) {
    headers['Authorization'] = `Bearer ${key}`;
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 60000;
  const timeout = setTimeout(() => {
    controller.abort(new Error(`LLM request timed out after ${timeoutMs / 1000}s`));
  }, timeoutMs);

  const onParentAbort = () => {
    controller.abort(options.signal?.reason || new Error('Aborted by CEO'));
  };
  if (options.signal) {
    if (options.signal.aborted) {
      clearTimeout(timeout);
      throw new DOMException('Aborted by CEO', 'AbortError');
    }
    options.signal.addEventListener('abort', onParentAbort, { once: true });
  }

  try {
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: options.temperature ?? 0.55,
      max_tokens: options.maxTokens ?? 1600,
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      let parsedMsg = errText.slice(0, 320);
      try {
        const j = JSON.parse(errText);
        parsedMsg = j?.error?.message || j?.message || parsedMsg;
      } catch {
        // ignore JSON parse failure
      }
      throw new Error(`LLM HTTP ${res.status}: ${parsedMsg || res.statusText}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: { content?: string | Array<{ text?: string }>; reasoning_content?: string; reasoning?: string };
        text?: string;
      }>;
    };

    const choice = data?.choices?.[0];
    let content = '';
    const rawContent = choice?.message?.content;
    if (typeof rawContent === 'string') {
      content = rawContent;
    } else if (Array.isArray(rawContent)) {
      content = rawContent.map((part) => part?.text || '').join('');
    } else if (typeof choice?.text === 'string') {
      content = choice.text;
    }

    const reasoning = choice?.message?.reasoning_content || choice?.message?.reasoning;
    if (!content.trim()) {
      throw new Error('LLM returned an empty response.');
    }

    return { content: content.trim(), reasoning: reasoning?.trim() };
  } finally {
    clearTimeout(timeout);
    if (options.signal) {
      options.signal.removeEventListener('abort', onParentAbort);
    }
  }
}

export async function listLLMModels(
  baseUrl: string,
  apiKey: string
): Promise<{ ok: boolean; models: { id: string; name?: string }[] }> {
  const endpoint = normalizeChatCompletionsUrl(baseUrl).replace(/\/chat\/completions$/i, '/models');
  const headers: Record<string, string> = { Accept: 'application/json' };
  const key = (apiKey || '').trim();
  if (key) headers['Authorization'] = `Bearer ${key}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error('Model list request timed out')), 12000);
  try {
    const res = await fetch(endpoint, { method: 'GET', headers, signal: controller.signal });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${errText.slice(0, 200) || res.statusText}`);
    }
    const data = (await res.json()) as {
      data?: Array<{ id?: string; name?: string; display_name?: string }>;
    };
    const models = (data?.data || [])
      .filter((m) => typeof m?.id === 'string' && m.id.trim().length > 0)
      .map((m) => ({
        id: String(m.id).trim(),
        name: (m.display_name || m.name || undefined) as string | undefined,
      }));
    return { ok: true, models };
  } finally {
    clearTimeout(timeout);
  }
}

export async function testLLMConnection(config: ApiConfig): Promise<{ ok: boolean; reply: string; endpoint: string; latencyMs: number }> {
  const endpoint = normalizeChatCompletionsUrl(config.baseUrl);
  const start = Date.now();
  const { content } = await callLLM(
    config,
    [{ role: 'user', content: 'Reply with: OK' }],
    { maxTokens: 5, temperature: 0, timeoutMs: 18000 }
  );
  return {
    ok: true,
    reply: content.slice(0, 60),
    endpoint,
    latencyMs: Date.now() - start,
  };
}

export function extractJsonObject<T>(raw: string): T {
  const trimmed = raw.trim();
  // Strip ```json ... ``` fences if present
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate) as T;
  } catch {
    // Fallback: slice first '{' to last '}'
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      const slice = candidate.slice(start, end + 1);
      // Clean trailing commas before } or ]
      const cleaned = slice.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(cleaned) as T;
    }
    throw new Error('Failed to parse valid JSON from LLM response.');
  }
}

export function isAbortError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  if (err instanceof Error) {
    if (err.name === 'AbortError' || err.name === 'CanceledError') return true;
    const msg = err.message.toLowerCase();
    return msg.includes('abort') || msg.includes('canceled') || msg.includes('cancelled');
  }
  return false;
}
