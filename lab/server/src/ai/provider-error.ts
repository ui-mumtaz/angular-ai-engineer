/** One vocabulary for provider failures, so routes never import a vendor's error classes. */
export type ProviderErrorKind = 'auth' | 'rate_limit' | 'timeout' | 'bad_request' | 'unavailable' | 'aborted' | 'bad_output' | 'budget';

export class ProviderError extends Error {
  constructor(readonly kind: ProviderErrorKind, readonly provider: string, readonly status?: number, readonly providerRequestId?: string,
    /** For our log, for example "summary:too_big". Field names and rules, never values. */
    readonly detail?: string) {
    super(`${provider}: ${kind}${status ? ` (HTTP ${status})` : ''}`); // no vendor message: it can echo input or part of a key
  }
}

/** Another provider can only help when this one is down, busy or slow. Our own mistakes and refusals must stay visible. */
export const canTryAnother = (e: ProviderError) => e.kind === 'rate_limit' || e.kind === 'timeout' || e.kind === 'unavailable';

/** Both SDKs throw errors with the same class names and a numeric `status`, so one mapping covers both. */
export function toProviderError(err: unknown, provider: string): ProviderError {
  if (err instanceof ProviderError) return err;
  const e = err as { status?: number; requestID?: string | null; constructor?: { name?: string } };
  const name = e?.constructor?.name;
  const status = typeof e?.status === 'number' ? e.status : undefined;
  const make = (kind: ProviderErrorKind) => new ProviderError(kind, provider, status, e?.requestID ?? undefined);
  if (name === 'APIUserAbortError') return make('aborted');
  if (name === 'APIConnectionTimeoutError' || status === 408) return make('timeout');
  if (status === 401 || status === 403) return make('auth');
  if (status === 429) return make('rate_limit');
  if (status !== undefined && status >= 400 && status < 500) return make('bad_request');
  return make('unavailable');
}

/** What the browser is told. Auth and bad_request are our fault, so the user only learns that the service failed. */
export function toHttp(e: ProviderError): { status: number; body: { code: string; message: string; retryable: boolean } } {
  switch (e.kind) {
    case 'rate_limit': return { status: 503, body: { code: 'busy', message: 'The assistant is busy. Please try again shortly.', retryable: true } };
    case 'timeout': return { status: 504, body: { code: 'timeout', message: 'The assistant took too long. Please try again.', retryable: true } };
    case 'unavailable': return { status: 502, body: { code: 'unavailable', message: 'The assistant is unavailable. Please try again.', retryable: true } };
    case 'budget': return { status: 429, body: { code: 'budget', message: 'The daily limit for the assistant is used up. It starts again tomorrow.', retryable: false } };
    default: return { status: 502, body: { code: 'failed', message: 'The assistant could not answer.', retryable: false } };
  }
}
