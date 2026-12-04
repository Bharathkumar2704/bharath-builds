import "server-only";

/**
 * One interface over free (and optional paid) LLM providers.
 * Order: Gemini (free tier) → Groq (free tier) → Anthropic (only if a key is set).
 * If a provider fails before sending any text (e.g. free-tier limit reached), the next one is tried.
 * Free tiers never bill: over the limit they return an error, which the callers turn into a graceful fallback.
 */
export type Msg = { role: "user" | "assistant"; content: string };
export type Purpose = "chat" | "write";

type Provider = {
  name: string;
  stream: (system: string, messages: Msg[], maxTokens: number, purpose: Purpose, signal?: AbortSignal) => AsyncGenerator<string>;
};

async function* sseLines(res: Response) {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
  if (buf.trim().startsWith("data:")) yield buf.trim().slice(5).trim();
}

async function failure(res: Response, name: string) {
  const text = await res.text().catch(() => "");
  return new Error(`${name} ${res.status}: ${text.slice(0, 200)}`);
}

const gemini: Provider = {
  name: "gemini",
  async *stream(system, messages, maxTokens, purpose, signal) {
    const model = purpose === "chat" ? process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite" : process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: maxTokens, temperature: purpose === "chat" ? 0.3 : 0.7 },
      }),
    });
    if (!res.ok) throw await failure(res, "Gemini");
    for await (const data of sseLines(res)) {
      try {
        const j = JSON.parse(data);
        for (const p of j.candidates?.[0]?.content?.parts || []) if (p.text && !p.thought) yield p.text as string;
      } catch {
        /* ignore keep-alives */
      }
    }
  },
};

// Any OpenAI-compatible API. Groq by default; set OPENAI_COMPAT_BASE_URL to use e.g. OpenRouter instead.
const groq: Provider = {
  name: "groq",
  async *stream(system, messages, maxTokens, purpose, signal) {
    const base = process.env.OPENAI_COMPAT_BASE_URL || "https://api.groq.com/openai/v1";
    const model = (purpose === "chat" ? process.env.GROQ_CHAT_MODEL : process.env.GROQ_MODEL) || process.env.GROQ_MODEL || "openai/gpt-oss-120b";
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model,
        stream: true,
        max_tokens: maxTokens,
        temperature: purpose === "chat" ? 0.3 : 0.7,
        messages: [{ role: "system", content: system }, ...messages],
      }),
    });
    if (!res.ok) throw await failure(res, "Groq");
    for await (const data of sseLines(res)) {
      if (data === "[DONE]") break;
      try {
        const t = JSON.parse(data).choices?.[0]?.delta?.content;
        if (t) yield t as string;
      } catch {
        /* ignore */
      }
    }
  },
};

const anthropic: Provider = {
  name: "anthropic",
  async *stream(system, messages, maxTokens, purpose, signal) {
    const model = purpose === "chat" ? process.env.CHAT_MODEL || "claude-haiku-5-5" : process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, stream: true }),
    });
    if (!res.ok) throw await failure(res, "Anthropic");
    for await (const data of sseLines(res)) {
      try {
        const j = JSON.parse(data);
        if (j.type === "content_block_delta" && j.delta?.type === "text_delta") yield j.delta.text as string;
      } catch {
        /* ignore */
      }
    }
  },
};

export function providers(): Provider[] {
  const list: Provider[] = [];
  if (process.env.GEMINI_API_KEY) list.push(gemini);
  if (process.env.GROQ_API_KEY) list.push(groq);
  if (process.env.ANTHROPIC_API_KEY) list.push(anthropic);
  return list;
}

export function aiConfigured() {
  return providers().length > 0;
}

export function providerNames() {
  return providers().map((p) => p.name);
}

/** Streams text from the first provider that works. Throws only if every provider fails before any output. */
export async function* streamText(opts: { system: string; messages: Msg[]; maxTokens: number; purpose: Purpose; signal?: AbortSignal }) {
  const errors: string[] = [];
  for (const p of providers()) {
    let sent = false;
    try {
      for await (const t of p.stream(opts.system, opts.messages, opts.maxTokens, opts.purpose, opts.signal)) {
        sent = true;
        yield t;
      }
      if (sent) return;
      errors.push(`${p.name}: empty response`);
    } catch (e) {
      if (sent) return; // partial answer already shown; stop quietly
      errors.push(String((e as Error).message || e));
      console.error(`[llm] ${p.name} failed:`, (e as Error).message);
    }
  }
  throw new Error(errors.length ? `All AI providers failed. ${errors.join(" | ")}` : "No AI provider is configured.");
}

export async function generateText(opts: { system: string; messages: Msg[]; maxTokens: number; purpose: Purpose }) {
  let out = "";
  for await (const t of streamText(opts)) out += t;
  return out;
}

/** Wraps an async text generator as a streaming HTTP body. onFail lets the caller send a fallback text. */
export function toStream(gen: AsyncGenerator<string>, onFail: (err: Error) => string) {
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let any = false;
      try {
        for await (const t of gen) {
          any = true;
          controller.enqueue(enc.encode(t));
        }
      } catch (e) {
        controller.enqueue(enc.encode((any ? "\n\n" : "") + onFail(e as Error)));
      } finally {
        controller.close();
      }
    },
    cancel() {
      gen.return(undefined);
    },
  });
}
