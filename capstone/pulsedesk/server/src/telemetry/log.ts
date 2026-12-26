import { trace } from '@opentelemetry/api';

/** The only things that a log line may contain. A new field is a decision, and a reviewer sees it here. Never: text of customers, headers, addresses, keys. */
export interface LogFields {
  requestId?: string; method?: string; route?: string; status?: number; ms?: number;
  provider?: string; model?: string; feature?: string; error?: string; open?: boolean;
  port?: number; signal?: string; check?: string;
}
const ALLOWED: Record<keyof LogFields, true> = {
  requestId: true, method: true, route: true, status: true, ms: true, provider: true, model: true, feature: true, error: true, open: true, port: true, signal: true, check: true,
};
export type Level = 'info' | 'warn' | 'error';

/** One JSON object in one line, with the id of the trace: from a log line to the whole story in one click. */
export function logEvent(level: Level, event: string, fields: LogFields = {}, write: (line: string) => void = console.log): void {
  const safe = Object.fromEntries(Object.entries(fields).filter(([k, v]) => Object.hasOwn(ALLOWED, k) && v !== undefined).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 100) : v]));
  write(JSON.stringify({ at: new Date().toISOString(), level, event, ...safe, traceId: trace.getActiveSpan()?.spanContext().traceId }));
}
