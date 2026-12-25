import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openWire, type Seen } from './wire.js';

/** A tiny "server" in one line of JavaScript. `m` is the message that just arrived. */
const program = (body: string) => ['-e', `require('node:readline').createInterface({input:process.stdin}).on('line',(l)=>{const m=JSON.parse(l);const say=(x)=>console.log(typeof x==='string'?x:JSON.stringify({jsonrpc:'2.0',id:m.id,...x}));${body}})`];
async function using<T>(body: string, run: (w: ReturnType<typeof openWire>, seen: Seen[]) => Promise<T>, timeoutMs = 5000) {
  const seen: Seen[] = [], w = openWire(process.execPath, program(body), { onLine: (s) => seen.push(s), timeoutMs });
  try { return await run(w, seen); } finally { await w.close(); }
}

test('every request says which protocol version it speaks', () => using('say({result:m.params._meta})', async (w) => {
  const { result } = await w.send('tools/list');
  assert.equal(result['io.modelcontextprotocol/protocolVersion'], '2026-07-28');
  assert.deepEqual(result['io.modelcontextprotocol/clientCapabilities'], {});
}));

test('answers find their question by id, also in the wrong order', () => using(`if(m.method==='slow')setTimeout(()=>say({result:'slow'}),80);else say({result:'fast'})`, async (w, seen) => {
  const [a, b] = await Promise.all([w.send('slow'), w.send('fast')]);
  assert.deepEqual([a.result, b.result], ['slow', 'fast']);
  assert.match(seen.filter((s) => s.way === 'in')[0]!.line, /fast/);
}));

test('a line that is not a message is noise, and the next message still arrives', () => using(`say('debug: hello');say({result:1})`, async (w, seen) => {
  assert.equal((await w.send('x')).result, 1);
  assert.deepEqual(seen.filter((s) => s.way === 'noise').map((s) => s.line), ['debug: hello']);
}));

test('silence ends with a clear error', () => using('', async (w) => { await assert.rejects(w.send('tools/list'), /no answer to tools\/list after 60 ms/); }, 60));

test('a server that dies fails the open question at once, and every later one', () => using('process.exit(3)', async (w) => {
  await assert.rejects(w.send('a'), /ended with code 3/);
  await assert.rejects(w.send('b'), /ended with code 3/);
}));

test('the server does not get our environment', async () => {
  process.env.WIRE_TEST_SECRET = 'fake';
  try { await using('say({result:process.env.WIRE_TEST_SECRET??null})', async (w) => assert.equal((await w.send('x')).result, null)); } finally { delete process.env.WIRE_TEST_SECRET; }
});
