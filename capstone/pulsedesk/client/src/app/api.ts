import { Injectable } from '@angular/core';

/** A sentence for people, and a code for our own code. */
export class ApiError extends Error { constructor(message: string, readonly code: string, readonly status: number) { super(message); } }

/** The only place that talks to the server. Every failure becomes an ApiError with a sentence that a person can read. */
@Injectable({ providedIn: 'root' })
export class Api {
  get<T>(path: string): Promise<T> { return this.send<T>('GET', path); }
  post<T>(path: string, body: unknown = {}): Promise<T> { return this.send<T>('POST', path, body); }
  delete(path: string): Promise<void> { return this.send<void>('DELETE', path); }

  private async send<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.open(method, path, body);
    return (res.status === 204 ? undefined : await res.json()) as T;
  }
  /** For answers that arrive in pieces. */
  async open(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<Response> {
    let res: Response;
    try { res = await fetch(`/api${path}`, { method, signal, ...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }); }
    catch (err) { if (signal?.aborted) throw err; throw new ApiError("We can't reach the server. Please try again.", 'offline', 0); }
    if (res.ok) return res;
    const problem = await res.json().catch(() => ({})) as { code?: string; message?: string };
    throw new ApiError(problem.message ?? 'Something went wrong. Please try again.', problem.code ?? 'failed', res.status);
  }
}
