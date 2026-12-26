import { createHash } from 'node:crypto';
import OpenAI from 'openai';
import type { ClientOptions } from '../ai/contract.js';
import { ProviderError, toProviderError } from '../ai/provider-error.js';

/** Turns text into a list of numbers. Texts with a similar meaning get similar numbers. */
export interface Embedder {
  /** Vectors of two different models can't be compared, so the name is part of everything that we save. */
  readonly model: string;
  embed(texts: string[], signal?: AbortSignal): Promise<{ vectors: number[][]; tokens: number }>;
}

export class OpenAiEmbedder implements Embedder {
  private readonly client: OpenAI;
  constructor(apiKey: string, readonly model = 'text-embedding-3-small', o: ClientOptions & { batch?: number } = {}) {
    this.client = new OpenAI({ apiKey, timeout: o.timeoutMs ?? 30_000, maxRetries: o.maxRetries ?? 2, fetch: o.fetch });
    this.batch = o.batch ?? 100;
  }
  private readonly batch: number;

  async embed(texts: string[], signal?: AbortSignal) {
    const vectors: number[][] = []; let tokens = 0;
    try {
      for (let i = 0; i < texts.length; i += this.batch) { // many texts in one request: faster than one by one
        const input = texts.slice(i, i + this.batch);
        const r = await this.client.embeddings.create({ model: this.model, input, encoding_format: 'float' }, { signal });
        const sorted = [...r.data].sort((a, b) => a.index - b.index);
        if (sorted.length !== input.length || sorted.some((d, k) => d.index !== k)) throw new ProviderError('bad_output', 'openai'); // a shifted list would connect every text with the wrong vector
        vectors.push(...sorted.map((d) => d.embedding)); tokens += r.usage.prompt_tokens;
      }
      return { vectors, tokens };
    } catch (err) { throw toProviderError(err, 'openai'); }
  }
}

/** The same text and the same model give the same vector, so we pay for it once. Keep the map in a file or a table between two runs. */
export class CachedEmbedder implements Embedder {
  readonly model: string;
  constructor(private readonly inner: Embedder, private readonly saved: Map<string, number[]> = new Map()) { this.model = inner.model; }
  async embed(texts: string[], signal?: AbortSignal) {
    const keys = texts.map((t) => createHash('sha256').update(`${this.model}\n${t}`).digest('hex'));
    const missing = new Map(keys.map((k, i) => [k, texts[i]!] as const).filter(([k]) => !this.saved.has(k)));
    let tokens = 0;
    if (missing.size) {
      const r = await this.inner.embed([...missing.values()], signal); tokens = r.tokens;
      [...missing.keys()].forEach((k, i) => this.saved.set(k, r.vectors[i]!));
    }
    return { vectors: keys.map((k) => this.saved.get(k)!), tokens };
  }
}
