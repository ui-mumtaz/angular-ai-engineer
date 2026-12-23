// Runs without a browser: npm run test:sse
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readEvents } from './sse.ts';

const bytes = new TextEncoder().encode(': still here\n\nevent: delta\ndata: {"type":"delta","text":"Done 👍 "}\n\nevent: delta\ndata: {"type":"delta","text":"नमस्ते"}\n\nevent: done\ndata: {"type":"done","finish":"complete"}\n\n');
const inChunksOf = (n: number) => new ReadableStream<Uint8Array>({ start(c) { for (let i = 0; i < bytes.length; i += n) c.enqueue(bytes.slice(i, i + n)); c.close(); } });

test('heartbeats are not events, but they prove that the connection is alive', async () => {
  let bytesSeen = 0;
  const beats = new ReadableStream<Uint8Array>({ start(c) { for (let i = 0; i < 3; i++) c.enqueue(new TextEncoder().encode(': still here\n\n')); c.close(); } });
  for await (const _ of readEvents(beats, () => { bytesSeen++; })) assert.fail('no event expected');
  assert.equal(bytesSeen, 3);
});
test('the same events come out, wherever the network cuts the bytes', async () => {
  for (let n = 1; n <= bytes.length; n++) {
    const out = []; for await (const e of readEvents(inChunksOf(n))) out.push(e);
    assert.deepEqual(out, [{ type: 'delta', text: 'Done 👍 ' }, { type: 'delta', text: 'नमस्ते' }, { type: 'done', finish: 'complete' }], `chunks of ${n} bytes`);
  }
});
