/** The events of our server, for any type with a "type". A network chunk is not an event: it can hold half an event, three events, or half an emoji. */
export async function* readEvents<T>(body: ReadableStream<Uint8Array>, alive = () => {}): AsyncGenerator<T> {
  const reader = body.getReader(), decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      alive(); // any bytes count, heartbeats too
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split('\n\n');
      buffer = frames.pop()!; // the last part may be incomplete
      for (const frame of frames) {
        const data = frame.split('\n').find((line) => line.startsWith('data: '));
        if (data) yield JSON.parse(data.slice(6)) as T;
      }
    }
  } finally { reader.cancel().catch(() => {}); }
}
