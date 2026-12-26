import { z } from 'zod';
import type { AiProvider, ModelEvent, StreamRequest, StructuredRequest, StructuredResult, TextRequest, TextResult, ToolProvider, ToolTurn, ToolTurnRequest } from '../ai/contract.js';
import { costUsd } from '../ai/pricing.js';
import { toProviderError } from '../ai/provider-error.js';
import type { CallResult, UsageContext, UsageLedger } from './ledger.js';

/** The most that this call can cost. We guess the input (3 characters per token is more than usual in English), and the output has our own cap. */
export function maxCostUsd(model: string, characters: number, maxOutputTokens: number): number {
  const inputTokens = Math.ceil(characters / 3);
  return costUsd(model, { inputTokens, cacheWriteTokens: inputTokens, outputTokens: maxOutputTokens }); // a model without a price is an error here, before the call
}

/**
 * A provider that writes down every call, and stops before the budget is gone. Put it around each real provider,
 * below the fallback: then the second provider is billed under its own name.
 */
export class MeteredProvider implements AiProvider, ToolProvider {
  constructor(private readonly inner: AiProvider & ToolProvider, private readonly ledger: UsageLedger, private readonly context: UsageContext) {}
  get name() { return this.inner.name; }
  get model() { return this.inner.model; }

  generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult> {
    return this.call(req, size(req), () => this.inner.generateText(req, signal));
  }
  generateStructured<S extends z.ZodType>(req: StructuredRequest<S>, signal?: AbortSignal): Promise<StructuredResult<z.infer<S>>> {
    return this.call(req, size(req) + 2_000, () => this.inner.generateStructured(req, signal)); // the schema is sent, too
  }
  /** Every round sends everything again: the tools, the steps, and the results. So all of it counts. */
  toolTurn(req: ToolTurnRequest, signal?: AbortSignal): Promise<ToolTurn> {
    const tools = JSON.stringify(req.tools.map((t) => [t.name, t.description, z.toJSONSchema(t.input)])).length;
    const characters = req.instructions.length + req.messages.reduce((n, m) => n + m.content.length, 0) + tools + JSON.stringify(req.steps).length;
    return this.call(req, characters, () => this.inner.toolTurn(req, signal));
  }

  private async call<T extends Pick<TextResult, 'usage' | 'providerRequestId'>>(req: { maxOutputTokens: number }, characters: number, run: () => Promise<T>): Promise<T> {
    const done = await this.start(characters, req.maxOutputTokens);
    try {
      const r = await run();
      await done({ usage: r.usage, providerRequestId: r.providerRequestId });
      return r;
    } catch (err) { await done(failed(err, this.name)); throw err; }
  }

  async *streamText(req: StreamRequest, signal?: AbortSignal): AsyncIterable<ModelEvent> {
    const done = await this.start(req.instructions.length + req.messages.reduce((n, m) => n + m.content.length, 0), req.maxOutputTokens);
    const started = performance.now();
    let firstTextMs: number | undefined, result: Omit<CallResult, 'ms'> = { error: 'aborted' }; // the reader can leave the loop at any time
    try {
      for await (const e of this.inner.streamText(req, signal)) {
        if (e.type === 'delta') firstTextMs ??= Math.round(performance.now() - started);
        else result = { usage: e.usage, providerRequestId: e.providerRequestId };
        yield e;
      }
    } catch (err) { result = failed(err, this.name); throw err; }
    finally { await done({ ...result, firstTextMs }); }
  }

  /** Returns the function that closes the row. A second call does nothing. */
  private async start(characters: number, maxOutputTokens: number) {
    const id = await this.ledger.reserve(this.context, this.name, this.model, maxCostUsd(this.model, characters, maxOutputTokens));
    const started = performance.now();
    return (r: Omit<CallResult, 'ms'>) => this.ledger.settle(id, this.model, { ...r, ms: Math.round(performance.now() - started) })
      .catch((e: Error) => console.error(`[usage] row ${id} not written: ${e.message}`)); // the customer still gets the answer; the reserved amount stays
  }
}
/** A picture has no characters, but it isn't free: a big one in full detail needed 10,145 tokens in lesson 25. For a PDF, we count 20 pages. */
const PICTURE = 11_000 * 3;
const mediaSize = (r: TextRequest) => (r.media ?? []).reduce((n, m) => n + PICTURE * (m.type === 'application/pdf' ? 20 : 1), 0);
const size = (r: TextRequest) => r.instructions.length + (r.stable?.length ?? 0) + r.input.length + mediaSize(r);
const failed = (err: unknown, provider: string) => { const e = toProviderError(err, provider); return { error: e.detail === 'breaker_open' ? 'breaker_open' : e.kind, providerRequestId: e.providerRequestId }; };
