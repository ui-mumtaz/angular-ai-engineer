import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

/** Mirrors the backend's normalized events. No provider formats in Angular. */
export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; provider: string; model: string; finish: 'complete' | 'length' | 'blocked' | 'unknown'; usage?: { inputTokens: number; outputTokens: number } }
  | { type: 'error'; message: string };

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

@Injectable({ providedIn: 'root' })
export class ChatStreamService {
  /** POST + SSE over fetch. Unsubscribing aborts the request, and the server stops the model. */
  stream(messages: ChatMessage[]): Observable<StreamEvent> {
    return new Observable<StreamEvent>((subscriber) => {
      const abort = new AbortController();
      (async () => {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages }),
          signal: abort.signal,
        });
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';
          for (const frame of frames) {
            const data = frame.split('\n').find((l) => l.startsWith('data: '));
            if (data) subscriber.next(JSON.parse(data.slice(6)) as StreamEvent);
          }
        }
        subscriber.complete();
      })().catch((err) => { if (!abort.signal.aborted) subscriber.error(err); });
      return () => abort.abort();
    });
  }
}
