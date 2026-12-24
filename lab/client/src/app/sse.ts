/** What our backend promises: pieces of text, then exactly one `done` or `error`. No provider formats in Angular. */
export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; finish: 'complete' | 'length' | 'blocked' | 'unknown'; trimmed?: true }
  | { type: 'error'; code: string; message: string; retryable: boolean };

/** A network chunk is not an event: it can hold half an event, three events, or half an emoji. */
export async function* readEvents(body: ReadableStream<Uint8Array>, alive = () => {}): AsyncGenerator<StreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      alive(); // any bytes count, heartbeats too
      buffer += decoder.decode(value, { stream: true }); // keeps half a character for the next chunk
      const frames = buffer.split('\n\n');
      buffer = frames.pop()!; // the last part may be incomplete
      for (const frame of frames) {
        const data = frame.split('\n').find((line) => line.startsWith('data: ')); // heartbeats have none
        if (data) yield JSON.parse(data.slice(6)) as StreamEvent;
      }
    }
  } finally { reader.cancel().catch(() => {}); }
}
