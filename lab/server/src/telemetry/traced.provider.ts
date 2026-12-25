import { context, metrics, SpanKind, trace, type Span } from '@opentelemetry/api';
import type { z } from 'zod';
import type { AiProvider, ModelEvent, StreamRequest, StructuredRequest, StructuredResult, TextRequest, TextResult, ToolProvider, ToolTurn, ToolTurnRequest, Usage } from '../ai/contract.js';
import { inSpan, markFailed, startSpan } from './telemetry.js';

/**
 * Every model call becomes a span and three numbers. The names follow the OpenTelemetry conventions for generative AI,
 * so other tools understand them. The question and the answer are not in there: they belong to the customer.
 */
export class TracedProvider implements AiProvider, ToolProvider {
  constructor(private readonly inner: AiProvider & Partial<ToolProvider>) {}
  get name() { return this.inner.name; }
  get model() { return this.inner.model; }

  generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult> { return this.call(req, () => this.inner.generateText(req, signal)); }
  generateStructured<S extends z.ZodType>(req: StructuredRequest<S>, signal?: AbortSignal): Promise<StructuredResult<z.infer<S>>> { return this.call(req, () => this.inner.generateStructured(req, signal)); }

  toolTurn(req: ToolTurnRequest, signal?: AbortSignal): Promise<ToolTurn> {
    const { inner } = this;
    if (!inner.toolTurn) throw new Error(`${this.name} has no tools`);
    return this.call(req, () => inner.toolTurn!(req, signal));
  }

  private call<T extends Pick<TextResult, 'usage' | 'model' | 'providerRequestId'> & { finish?: string }>(req: { maxOutputTokens: number }, run: () => Promise<T>): Promise<T> {
    const started = performance.now();
    return inSpan(`chat ${this.model}`, this.about(req), async (span) => {
      try { const r = await run(); this.done(span, started, r); return r; } catch (err) { this.count(started, (err as { kind?: string }).kind ?? 'unknown'); throw err; }
    }, SpanKind.CLIENT);
  }

  async *streamText(req: StreamRequest, signal?: AbortSignal): AsyncIterable<ModelEvent> {
    const started = performance.now(), span = startSpan(`chat ${this.model}`, this.about(req), SpanKind.CLIENT);
    let first = true, ended = false;
    try {
      for await (const e of inside(span, this.inner.streamText(req, signal))) {
        if (e.type === 'delta' && first) { first = false; span.addEvent('first_text'); span.setAttribute('app.first_text_ms', Math.round(performance.now() - started)); }
        if (e.type === 'done') { ended = true; this.done(span, started, e); }
        yield e;
      }
    } catch (err) { ended = true; markFailed(span, err); this.count(started, (err as { kind?: string }).kind ?? 'unknown'); throw err; }
    finally { if (!ended) { span.setAttribute('error.type', 'aborted'); this.count(started, 'aborted'); } span.end(); }
  }

  private about = (req: { maxOutputTokens: number }) => ({ 'gen_ai.operation.name': 'chat', 'gen_ai.provider.name': this.name === 'claude' ? 'anthropic' : this.name, 'gen_ai.request.model': this.model, 'gen_ai.request.max_tokens': req.maxOutputTokens });

  private done(span: Span, started: number, r: { usage?: Usage; model: string; finish?: string; providerRequestId?: string }) {
    span.setAttributes({
      'gen_ai.response.model': r.model, 'gen_ai.usage.input_tokens': r.usage?.inputTokens, 'gen_ai.usage.output_tokens': r.usage?.outputTokens, 'gen_ai.usage.cache_read.input_tokens': r.usage?.cachedInputTokens,
      ...(r.finish && { 'gen_ai.response.finish_reasons': [r.finish] }), ...(r.providerRequestId && { 'app.provider_request_id': r.providerRequestId }),
    });
    this.count(started, undefined, r.usage);
  }

  /** Labels are short lists: provider, model, kind of error. A customer or a request id here would make thousands of series. */
  private count(started: number, error?: string, usage?: Usage) {
    const meter = metrics.getMeter('support-desk'), labels = { provider: this.name, model: this.model };
    meter.createHistogram('ai.call.duration', { unit: 's', advice: { explicitBucketBoundaries: [0.25, 0.5, 1, 2, 4, 8, 16, 30] } }).record((performance.now() - started) / 1_000, { ...labels, result: error ?? 'ok' });
    const tokens = meter.createCounter('ai.tokens');
    if (usage) { tokens.add(usage.inputTokens, { ...labels, type: 'input' }); tokens.add(usage.outputTokens, { ...labels, type: 'output' }); }
  }
}

/** A generator runs whenever somebody asks for the next piece, so each step has to be put back under its span. */
async function* inside<T>(span: Span, list: AsyncIterable<T>): AsyncIterable<T> {
  const here = trace.setSpan(context.active(), span), it = list[Symbol.asyncIterator]();
  try { for (;;) { const r = await context.with(here, () => it.next()); if (r.done) return; yield r.value; } } finally { await it.return?.(); }
}

/** The SDK repeats failed requests on its own, and nobody sees it. One span for each attempt makes that visible. */
export const tracedFetch = (inner: typeof fetch = fetch): typeof fetch => (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  return inSpan(`${init?.method ?? 'GET'} ${url.host}`, { 'server.address': url.host }, async (span) => {
    const r = await inner(input, init);
    span.setAttribute('http.response.status_code', r.status); if (!r.ok) markFailed(span, { name: String(r.status) });
    return r;
  }, SpanKind.CLIENT);
};
