/** Lesson 7 runs. Usage: npm run l07 -- <failures | chunks>  (fake network)   |   <speed [n] [long] | stop>  (real OpenAI calls). */
import type { AddressInfo } from 'node:net';
import type { AiProvider } from '../src/ai/contract.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/http/app.js';

const [run, n, long] = process.argv.slice(2);
const QUESTION = 'A customer was charged twice for one order. Explain what they should check, what we can do, and how long a refund usually takes.';
const LONG = 'Write a refund guide for our support team, about 500 words.';
const sse = (events: object[]) => events.map((e) => `event: ${(e as { type: string }).type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const delta = (d: string) => ({ type: 'response.output_text.delta', delta: d });
const fake = (body: string, status = 200) => (async () => new Response(body, { status, headers: { 'content-type': status === 200 ? 'text/event-stream' : 'application/json' } })) as unknown as typeof fetch;
const openai = (f: typeof fetch) => new OpenAiProvider('gpt-6-luna', 'test-key', { fetch: f, maxRetries: 0 });
const real = () => { const c = loadConfig(); return new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal()); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Our real server on a free port, and a browser-like request. */
async function chat(p: AiProvider, use: (res: Response, stop: () => void) => Promise<void>, content = 'Hi') {
  const s = createApp(p, undefined, () => {}).listen(0); await new Promise((r) => s.once('listening', r));
  const browser = new AbortController();
  const res = await fetch(`http://localhost:${(s.address() as AddressInfo).port}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content }] }), signal: browser.signal });
  await use(res, () => browser.abort()); await wait(200); s.close();
}

const runs: Record<string, () => Promise<void>> = {
  async failures() {
    const show = (name: string) => async (r: Response) => console.log(`--- ${name}\nHTTP ${r.status}\n${(await r.text()).trim()}`);
    await chat(openai(fake('{"error":{"message":"x"}}', 401)), show('wrong key (fake 401)'));
    await chat(openai(fake(sse([delta('Your refund'), delta(' is not')]))), show('the connection ends in the middle'));
  },
  /** The network cuts bytes, not events. */
  async chunks() {
    const bytes = new TextEncoder().encode(sse([{ type: 'delta', text: 'Done 👍' }]));
    const cut = bytes.findIndex((b) => b > 127) + 2; // in the middle of the emoji
    const parts = [bytes.slice(0, cut), bytes.slice(cut)];
    console.log('naive  ', JSON.stringify(parts.map((p) => new TextDecoder().decode(p)).join('')));
    const d = new TextDecoder();
    console.log('stream ', JSON.stringify(parts.map((p) => d.decode(p, { stream: true })).join('')));
    try { JSON.parse(new TextDecoder().decode(parts[0]).split('data: ')[1]!); } catch (e) { console.log('JSON.parse on the first chunk:', (e as Error).name); }
  },
  /** The same question, waiting for everything or streaming. Alternates, so a slow minute hits both. */
  async speed() {
    const p = real(), ask = long ? LONG : QUESTION, rows: { first: number; total: number; whole: number }[] = [];
    for (let i = 0; i < Number(n ?? 5); i++) {
      let t = performance.now(); let first = 0, total = 0;
      for await (const e of p.streamText({ instructions: 'Be helpful.', messages: [{ role: 'user', content: ask }], maxOutputTokens: 2000 })) { if (e.type === 'delta' && !first) first = performance.now() - t; total = performance.now() - t; }
      t = performance.now(); await p.generateText({ instructions: 'Be helpful.', input: ask, maxOutputTokens: 2000 });
      rows.push({ first, total, whole: performance.now() - t });
      const s = (x: number) => (x / 1000).toFixed(1).padStart(5) + ' s'; const r = rows.at(-1)!;
      console.log(`run ${i + 1}  stream: first words ${s(r.first)}, finished ${s(r.total)}   |   without streaming: ${s(r.whole)}`);
    }
    const mid = (k: 'first' | 'total' | 'whole') => (rows.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(rows.length / 2)]! / 1000).toFixed(1);
    console.log(`median  stream: first words ${mid('first')} s, finished ${mid('total')} s   |   without streaming: ${mid('whole')} s`);
  },
  /** The user presses stop after the first piece of text. */
  async stop() {
    await chat(real(), async (res, stop) => {
      const text = await res.body!.pipeThrough(new TextDecoderStream()).getReader().read();
      console.log(`browser: HTTP ${res.status}, first chunk ${JSON.stringify(text.value)}`);
      stop(); console.log('browser: stop');
    }, QUESTION);
  },
};
if (!run || !runs[run]) { console.error(`usage: npm run l07 -- <${Object.keys(runs).join(' | ')}>`); process.exit(1); }
await runs[run]!();
