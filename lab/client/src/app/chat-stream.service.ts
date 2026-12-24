import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { StreamEvent, readEvents } from './sse';

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

/** The server accepts at most 40 messages, and sends the model only the newest part of them. */
const MAX_SENT = 40;

/** No answer at all, or an error page from something in between that isn't our JSON. */
const UNREACHABLE: StreamEvent = { type: 'error', code: 'unreachable', message: "The assistant can't be reached. Check your connection and try again.", retryable: true };
const LOST: StreamEvent = { type: 'error', code: 'lost', message: 'The connection was lost. This answer is not complete.', retryable: true };

/** The server gives the model 30 s to start, then sends a heartbeat every 15 s. Longer silence: something in between died without telling us. */
const SILENCE_MS = 40_000;

@Injectable({ providedIn: 'root' })
export class ChatStreamService {
  /**
   * POST + SSE over fetch. Always ends with one `done` or one `error`, also when the connection just breaks.
   * Unsubscribing aborts the request, and the server closes the model call.
   */
  stream(messages: ChatMessage[]): Observable<StreamEvent> {
    return new Observable<StreamEvent>((subscriber) => {
      const abort = new AbortController();
      let started = false;
      let timer: ReturnType<typeof setTimeout>;
      const alive = () => { clearTimeout(timer); timer = setTimeout(() => abort.abort(), SILENCE_MS); };
      alive();
      (async () => {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: messages.slice(-MAX_SENT) }),
          signal: abort.signal,
        });
        if (!res.ok || !res.body) { subscriber.next({ type: 'error', ...(await res.json()) }); return; } // failed before the first word
        for await (const event of readEvents(res.body, alive)) {
          started = true;
          subscriber.next(event.type === 'done' && messages.length > MAX_SENT ? { ...event, trimmed: true } : event);
          if (event.type !== 'delta') return;
        }
        subscriber.next(LOST); // the stream ended, but nobody said "done"
      })().catch(() => subscriber.next(started ? LOST : UNREACHABLE)).finally(() => { clearTimeout(timer); subscriber.complete(); });
      return () => { clearTimeout(timer); abort.abort(); };
    });
  }
}
