import { readEvents } from './events';

const bytes = new TextEncoder().encode(': still here\n\nevent: step\ndata: {"type":"step","label":"Lesen 👍"}\n\nevent: answer\ndata: {"type":"answer","text":"नमस्ते"}\n\n');
const inChunksOf = (n: number) => new ReadableStream<Uint8Array>({ start(c) { for (let i = 0; i < bytes.length; i += n) c.enqueue(bytes.slice(i, i + n)); c.close(); } });

it('the same events come out, wherever the network cuts the bytes', async () => {
  for (let n = 1; n <= bytes.length; n++) {
    const out: unknown[] = []; for await (const e of readEvents(inChunksOf(n))) out.push(e);
    expect(out).toEqual([{ type: 'step', label: 'Lesen 👍' }, { type: 'answer', text: 'नमस्ते' }]);
  }
});
