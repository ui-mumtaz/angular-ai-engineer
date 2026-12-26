import { costUsd } from '../ai/pricing.js';
import { toProviderError } from '../ai/provider-error.js';
import type { Embedder } from '../rag/embed.js';
import type { UsageLedger } from './ledger.js';

/** The search costs money, too: very little for a question, and more for a big upload. The team pays for it, because one search can't be split. */
export class MeteredEmbedder implements Embedder {
  readonly model: string;
  constructor(private readonly inner: Embedder, private readonly ledger: UsageLedger, private readonly customerId = 'cus_team') { this.model = inner.model; }
  async embed(texts: string[], signal?: AbortSignal) {
    const most = costUsd(this.model, { inputTokens: Math.ceil(texts.reduce((n, t) => n + t.length, 0) / 3), outputTokens: 0 });
    const id = await this.ledger.reserve({ customerId: this.customerId, feature: 'search' }, 'openai', this.model, most), started = performance.now(), ms = () => Math.round(performance.now() - started);
    try {
      const r = await this.inner.embed(texts, signal);
      await this.ledger.settle(id, this.model, { usage: { inputTokens: r.tokens, outputTokens: 0 }, ms: ms() });
      return r;
    } catch (err) { await this.ledger.settle(id, this.model, { error: toProviderError(err, 'openai').kind, ms: ms() }); throw err; }
  }
}
