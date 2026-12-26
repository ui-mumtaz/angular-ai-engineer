import type { z } from 'zod';
import type { AiProvider, ModelEvent, StreamRequest, StructuredRequest, StructuredResult, TextRequest, TextResult, ToolProvider, ToolTurn, ToolTurnRequest } from '../ai/contract.js';
import { canTryAnother, ProviderError, toProviderError } from '../ai/provider-error.js';

/**
 * Like a fuse at home. After a few failures in a row, we stop asking a provider for a while, so customers don't wait
 * for a timeout that we already expect. Then one request may try again.
 */
export class BreakerProvider implements AiProvider, ToolProvider {
  private failures = 0;
  private openUntil = 0;
  constructor(private readonly inner: AiProvider & ToolProvider, private readonly o: { failures?: number; pauseMs?: number; now?: () => number; onChange?: (open: boolean) => void } = {}) {}
  get name() { return this.inner.name; }
  get model() { return this.inner.model; }

  async generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult> { return this.run(() => this.inner.generateText(req, signal)); }
  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>, signal?: AbortSignal): Promise<StructuredResult<z.infer<S>>> { return this.run(() => this.inner.generateStructured(req, signal)); }
  toolTurn(req: ToolTurnRequest, signal?: AbortSignal): Promise<ToolTurn> { return this.run(() => this.inner.toolTurn(req, signal)); }

  async *streamText(req: StreamRequest, signal?: AbortSignal): AsyncIterable<ModelEvent> {
    this.check();
    try { yield* this.inner.streamText(req, signal); this.good(); } catch (err) { throw this.bad(err); }
  }

  private async run<T>(call: () => Promise<T>): Promise<T> {
    this.check();
    try { const r = await call(); this.good(); return r; } catch (err) { throw this.bad(err); }
  }
  private get now() { return (this.o.now ?? Date.now)(); }
  private check() {
    if (this.now < this.openUntil) throw new ProviderError('unavailable', this.name, undefined, undefined, 'breaker_open');
    if (this.openUntil) this.openUntil = this.now + (this.o.pauseMs ?? 30_000); // this request is the test; the others keep waiting
  }
  private good() { if (this.openUntil) this.o.onChange?.(false); this.failures = 0; this.openUntil = 0; }
  private bad(err: unknown) {
    const e = toProviderError(err, this.name);
    if (!canTryAnother(e)) return e; // our own mistake says nothing about the provider
    if (++this.failures >= (this.o.failures ?? 3)) { if (!this.openUntil) this.o.onChange?.(true); this.openUntil = this.now + (this.o.pauseMs ?? 30_000); }
    return e;
  }
}
