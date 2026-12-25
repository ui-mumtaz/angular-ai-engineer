import { context, metrics, propagation, SpanKind, SpanStatusCode, trace, type Attributes, type Span } from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { MeterProvider } from '@opentelemetry/sdk-metrics';
import { BatchSpanProcessor, TracerProvider, type SpanProcessor } from '@opentelemetry/sdk-trace';

export interface TelemetryOptions {
  service: string;
  version: string;
  /** Where traces go, for example http://collector:4318. Nothing is sent without it. */
  tracesTo?: string;
  /** A port of its own, so the numbers are never reachable through the public one. */
  metrics?: { port: number; host: string };
  /** For tests and for our scripts. */
  processors?: SpanProcessor[];
}

/** Called once, before anything else starts. Without it, every span in our code is empty and costs almost nothing. */
export function startTelemetry(o: TelemetryOptions): { stop: () => Promise<void> } {
  const resource = resourceFromAttributes({ 'service.name': o.service, 'service.version': o.version });
  const tracer = new TracerProvider({
    resource, spanLimits: { attributeValueLengthLimit: 200 }, // a second net: no long text, whatever somebody puts in
    spanProcessors: [...(o.processors ?? []), ...(o.tracesTo ? [new BatchSpanProcessor({ exporter: new OTLPTraceExporter({ url: new URL('/v1/traces', o.tracesTo).href }) })] : [])],
  });
  const meter = new MeterProvider({ resource, readers: o.metrics ? [new PrometheusExporter({ ...o.metrics, withoutScopeInfo: true })] : [] });
  context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
  trace.setGlobalTracerProvider(tracer);
  metrics.setGlobalMeterProvider(meter);
  return {
    /** Sends what is still in the memory. Without this, the last seconds before a restart are missing: exactly the interesting ones. */
    stop: async () => {
      await Promise.allSettled([tracer.shutdown(), meter.shutdown()]);
      trace.disable(); metrics.disable(); context.disable(); propagation.disable();
    },
  };
}

const tracer = () => trace.getTracer('support-desk');

/** Only the kind of an error goes into a span. A message can contain a question, a name or a part of a key. */
export function markFailed(span: Span, err: unknown) {
  const e = err as { kind?: unknown; name?: unknown };
  span.setAttribute('error.type', String(typeof e?.kind === 'string' ? e.kind : (e?.name ?? 'unknown')));
  span.setStatus({ code: SpanStatusCode.ERROR });
}

/** One step with a beginning and an end. Steps that start inside become its children. */
export function inSpan<T>(name: string, attributes: Attributes, work: (span: Span) => Promise<T>, kind = SpanKind.INTERNAL): Promise<T> {
  return tracer().startActiveSpan(name, { attributes, kind }, async (span) => {
    try { return await work(span); } catch (err) { markFailed(span, err); throw err; } finally { span.end(); }
  });
}
export const startSpan = (name: string, attributes: Attributes, kind = SpanKind.INTERNAL) => tracer().startSpan(name, { attributes, kind });
