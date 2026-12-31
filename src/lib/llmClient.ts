export type ProviderId = 'openai' | 'anthropic' | 'gemini';

export interface Credentials {
  provider: ProviderId;
  model: string;
  key: string;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const providers: Record<ProviderId, { name: string; model: string; keyHint: string }> = {
  openai: { name: 'OpenAI', model: 'gpt-6-luna', keyHint: 'sk-...' },
  anthropic: { name: 'Anthropic', model: 'claude-haiku-5-5', keyHint: 'sk-ant-...' },
  gemini: { name: 'Google Gemini', model: 'gemini-3.8-flash', keyHint: 'AIza...' },
};

const STORE = 'leto.credentials';

export function loadCredentials(): Credentials | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) ?? 'null') as Credentials | null;
    return saved?.key && saved.provider in providers ? saved : null;
  } catch {
    return null;
  }
}

export function saveCredentials(value: Credentials | null): void {
  try {
    if (value) sessionStorage.setItem(STORE, JSON.stringify(value));
    else sessionStorage.removeItem(STORE);
  } catch {
    // Storage can be blocked. The key then lives in memory until the page closes.
  }
}

interface ProviderReply {
  choices?: { message?: { content?: string | null } }[];
  content?: { type: string; text?: string }[];
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string };
}

function buildRequest(c: Credentials, system: string, messages: Message[]): [string, RequestInit] {
  const json = { 'Content-Type': 'application/json' };
  switch (c.provider) {
    case 'openai':
      return [
        'https://api.openai.com/v1/chat/completions',
        {
          headers: { ...json, Authorization: `Bearer ${c.key}` },
          body: JSON.stringify({
            model: c.model,
            messages: [{ role: 'system', content: system }, ...messages],
            response_format: { type: 'json_object' },
            // Extraction needs no reasoning pass, and skipping it is faster and cheaper.
            ...(c.model.startsWith('gpt-6-luna') && { reasoning_effort: 'none' }),
          }),
        },
      ];
    case 'anthropic':
      return [
        'https://api.anthropic.com/v1/messages',
        {
          headers: {
            ...json,
            'x-api-key': c.key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
          body: JSON.stringify({ model: c.model, max_tokens: 4096, system, messages }),
        },
      ];
    case 'gemini':
      return [
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model)}:generateContent`,
        {
          headers: { ...json, 'x-goog-api-key': c.key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: messages.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            generationConfig: { responseMimeType: 'application/json' },
          }),
        },
      ];
  }
}

/** Sends one request straight from this browser to the provider and returns the reply text. */
export async function complete(c: Credentials, system: string, messages: Message[]): Promise<string> {
  const { name } = providers[c.provider];
  const [url, init] = buildRequest(c, system, messages);
  let response: Response;
  try {
    response = await fetch(url, { ...init, method: 'POST', signal: AbortSignal.timeout(60_000) });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error(`${name} did not answer within 60 seconds. Try again.`);
    }
    throw new Error(`Could not reach ${name}. Check your connection, then try again.`);
  }

  const body = (await response.json().catch(() => ({}))) as ProviderReply;
  if (!response.ok) {
    const detail = body.error?.message ?? `HTTP ${response.status}`;
    if (response.status === 401 || response.status === 403) {
      throw new Error(`${name} rejected the API key. ${detail}`);
    }
    throw new Error(`${name} returned an error. ${detail}`);
  }

  const text =
    c.provider === 'openai'
      ? body.choices?.[0]?.message?.content
      : c.provider === 'anthropic'
        ? body.content?.map((part) => part.text ?? '').join('')
        : body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
  if (!text) throw new Error(`${name} sent back an empty reply. Try again or pick another model.`);
  return text;
}
