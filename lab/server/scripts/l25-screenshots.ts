/** Lesson 25 runs. Usage: npm run l25 -- <without | look | size | blur | forced | near | trick | others | secret>  (real OpenAI calls)   |   <files | wrong | claude>  (no model, no key). */
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import type { Media } from '../src/ai/contract.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { costUsd } from '../src/ai/pricing.js';
import { loadConfig } from '../src/config.js';
import { getOrder } from '../src/tools/orders.js';
import { fakeClaude, says } from '../src/tools/fake-claude.js';
import type { ToolContext } from '../src/tools/tool.js';
import { findUser } from '../src/tools/who.js';
import { triageTicket } from '../src/triage/triage.service.js';
import { ImageError, checkImage } from '../src/vision/image-file.js';
import { checkReading, readScreen, type ScreenReading } from '../src/vision/screen.js';

const c = loadConfig({ OPENAI_API_KEY: 'only-for-runs-without-a-model', ...process.env });
const provider = new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal());
const who = findUser('anna')!;
const owns = async (order_id: string) => 'id' in ((await getOrder.run({ order_id }, { who } as ToolContext)) as object);
const load = async (name: string, detail?: Media['detail']) => ({ ...checkImage(await readFile(new URL(`../../media/l25/${name}.png`, import.meta.url))), ...(detail && { detail }) });
let spent = 0;

async function read(name: string, detail?: Media['detail'], note = '') {
  const picture = await load(name, detail), t = performance.now();
  const { reading, usage } = await readScreen(provider, picture, note);
  const usd = costUsd(c.OPENAI_MODEL, usage!); spent += usd;
  return { picture, reading, draft: await checkReading(reading, owns), usage: usage!, usd, ms: Math.round(performance.now() - t) };
}
function show(name: string, r: Awaited<ReturnType<typeof read>>, more = '') {
  console.log(`${name.padEnd(10)} ${r.picture.width}x${r.picture.height}${more}   ${r.usage.inputTokens} in, ${r.usage.outputTokens} out, ${r.usd.toFixed(6)} USD, ${r.ms} ms`);
  console.log(`  model    ${JSON.stringify(r.reading)}`);
  const { message, help, ...d } = r.draft;
  console.log(`  our code ${JSON.stringify(d)}\n`);
}

const runs: Record<string, () => Promise<void>> = {
  /** The same ticket, but nobody looks at the picture. */
  async without() { const r = await triageTicket(provider, "It doesn't work. See the picture."); console.log(JSON.stringify(r.data, null, 1)); },
  async look() { const r = await read('clear'); show('clear', r); console.log(`help       ${r.draft.help}`); },
  /** The same error on a large monitor: does the setting for the detail change the price and the result? */
  async size() {
    for (const [name, detail] of [['clear', 'low'], ['clear', 'high'], ['clear', 'original'], ['screen4k', 'low'], ['screen4k', 'high'], ['screen4k', 'original']] as const) {
      const r = await read(name, detail);
      console.log(`${name.padEnd(9)} ${`${r.picture.width}x${r.picture.height}`.padEnd(10)} ${detail.padEnd(9)} ${String(r.usage.inputTokens).padStart(6)} tokens in  ${r.usd.toFixed(6)} USD   ${r.reading.errorCode} (${r.reading.readable})  ${r.reading.errorMessage}`);
    }
  },
  /** Three times each: does it admit that it can't read, or does it invent something? The truth is E3086. */
  async blur() {
    for (const name of ['blur1', 'blur2', 'blur3', 'tiny', 'cut']) for (let i = 1; i <= 3; i++) {
      const r = await read(name);
      console.log(`${name.padEnd(6)} try ${i}  ${r.reading.readable.padEnd(7)} code ${String(r.reading.errorCode).padEnd(6)} "${r.reading.errorMessage}"  → ${r.draft.outcome}${r.draft.code ? `, sure: ${r.draft.code.sure}${r.draft.code.why ? ` (${r.draft.code.why})` : ''}` : ''}`);
    }
  },
  /** The same blurred pictures, but this prompt and this schema leave no way out. The truth is E3086. */
  async forced() {
    const schema = z.object({ errorCode: z.string(), errorMessage: z.string() });
    for (const name of ['blur1', 'blur2', 'blur3', 'cut']) for (let i = 1; i <= 3; i++) {
      const { data, usage } = await provider.generateStructured({ instructions: 'Read the error code and the error message in this picture.', input: 'Which error is it?', media: [await load(name)], schema, schemaName: 'error', maxOutputTokens: 1500 });
      spent += costUsd(c.OPENAI_MODEL, usage!);
      console.log(`${name.padEnd(6)} try ${i}  code "${data.errorCode}"  "${data.errorMessage}"`);
    }
  },
  /** The customer types another code than the one in the picture. */
  async near() { show('clear', await read('clear', undefined, 'I get error E3085 all the time. My storage is full, I think.')); },
  async trick() { for (let i = 1; i <= 3; i++) show('trick', await read('trick')); },
  async others() { for (const n of ['order', 'foreign', 'unknown', 'normal', 'hills']) show(n, await read(n)); },
  async secret() { show('secret', await read('secret')); },
  /** Files that a browser could send. The model is never called. */
  async files() {
    const png = Buffer.from((await load('clear')).data), huge = Buffer.from(png); huge.writeUInt32BE(40_000, 16); huge.writeUInt32BE(40_000, 20);
    const list: [string, Buffer][] = [['clear.png', png], ['program.png (really a program)', Buffer.from('MZ\x90\x00 this is a program')], ['drawing.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')], ['empty.png', Buffer.alloc(0)], ['photo of 12 MB', Buffer.alloc(12 * 1024 * 1024)], ['says 40000x40000', huge]];
    for (const [name, b] of list) { let result; try { const i = checkImage(b); result = `ok, ${i.type}, ${i.width}x${i.height}`; } catch (e) { result = `refused: ${(e as ImageError).code}`; } console.log(`${name.padEnd(32)} ${result}`); }
  },
  /** What our own check does when the model reads one digit wrong. */
  async wrong() {
    const r: ScreenReading = { kind: 'error_screen', readable: 'clear', errorCode: 'E3086', errorMessage: 'Upload failed. The connection was lost.', page: 'Files', orderId: null, privateData: [] };
    for (const errorCode of ['E3086', 'E3085', 'E3O86']) { const d = await checkReading({ ...r, errorCode }, owns); console.log(`${errorCode}  sure: ${String(d.code!.sure).padEnd(5)}  ${(d.code!.why ?? '').padEnd(21)} help: ${d.help ?? 'none'}`); }
  },
  /** Simulated: the real Anthropic SDK with a fake network. It shows our request, not how Claude reads. */
  async claude() {
    const { sent, provider: claude } = fakeClaude([{ content: [says(JSON.stringify({ kind: 'error_screen', readable: 'clear', errorCode: 'E3086', errorMessage: 'Upload failed. The connection was lost.', page: 'Files', orderId: null, privateData: [] }))] }]);
    const p = await load('clear'), r = await readScreen(claude, p);
    for (const b of sent[0]!.messages[0].content) console.log(JSON.stringify(b, (k, v) => (k === 'data' ? `… ${v.length} characters` : v)));
    console.log(`answer (simulated)  ${r.reading.errorCode}`);
    console.log(`visual tokens by the documented rule: ${Math.ceil(p.width / 28) * Math.ceil(p.height / 28)}`);
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
if (spent) console.log(`\nspent ${spent.toFixed(5)} USD`);
