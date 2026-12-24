import { once } from 'node:events';
import type { Response } from 'express';
import type { Finish, ModelEvent } from '../ai/contract.js';
import { toHttp, toProviderError } from '../ai/provider-error.js';

/** What the browser gets. Model names, usage and provider ids stay in our log. */
export type BrowserEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; finish: Finish; trimmed?: true } // trimmed: the model didn't see the oldest messages
  | { type: 'error'; code: string; message: string; retryable: boolean };

/** One SSE frame. JSON.stringify escapes line breaks, so model text can never end a frame early. */
const frame = (e: BrowserEvent) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`;

/**
 * Every stream ends with exactly one `done` or `error`. If neither arrives, the browser knows the connection broke.
 * Before the first event we can still answer with a real HTTP status. After it, the status is already sent.
 */
export async function sendStream(res: Response, events: AsyncIterable<ModelEvent>, left: AbortSignal, { heartbeatMs = 15_000, trimmed = false } = {}): Promise<void> {
  let beat: NodeJS.Timeout | undefined;
  try {
    for await (const e of events) {
      if (!res.headersSent) {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
        beat = setInterval(() => res.write(': still here\n\n'), heartbeatMs); // a comment: browsers ignore it, proxies see traffic
      }
      const ready = res.write(frame(e.type === 'done' ? { type: 'done', finish: e.finish, ...(trimmed && { trimmed }) } : e));
      if (!ready) await once(res, 'drain', { signal: left }); // the reader is slower than the model
    }
  } catch (err) {
    if (left.aborted) throw err; // nobody is listening
    const http = toHttp(toProviderError(err, 'stream'));
    if (!res.headersSent) res.status(http.status).json(http.body);
    else res.write(frame({ type: 'error', ...http.body }));
    throw err;
  } finally {
    clearInterval(beat);
    res.end();
  }
}
