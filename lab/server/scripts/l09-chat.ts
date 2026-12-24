/** Lesson 9 runs. Usage: npm run l09 -- <long | retries>  (real SDK, fake network)   |   <memory>  (real OpenAI calls). */
import type { AddressInfo } from 'node:net';
import type { ChatMessage } from '../src/ai/contract.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { recent } from '../src/chat/recent.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/http/app.js';

const sse = (events: object[]) => events.map((e) => `event: ${(e as { type: string }).type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const says = (text: string) => sse([{ type: 'response.output_text.delta', delta: text }, { type: 'response.completed', response: { model: 'o', status: 'completed', output: [], usage: { input_tokens: 1, output_tokens: 1 } } }]);
const quiet = console.log;

/** Our real server on a free port. The provider's own log lines are hidden, so the output stays readable. */
async function withServer(p: OpenAiProvider, use: (ask: (messages: ChatMessage[]) => Promise<{ status: number; body: string }>) => Promise<void>) {
  const s = createApp(p, undefined, () => {}).listen(0); await new Promise((r) => s.once('listening', r));
  const url = `http://localhost:${(s.address() as AddressInfo).port}/api/chat`;
  try {
    await use(async (messages) => {
      console.log = () => {};
      try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) }); return { status: r.status, body: await r.text() }; }
      finally { await new Promise((r) => setTimeout(r, 5)); console.log = quiet; }
    });
  } finally { s.closeAllConnections(); s.close(); }
}

const runs: Record<string, () => Promise<void>> = {
  /** A normal conversation that simply goes on, and one with a long answer in it. */
  async long() {
    const talk = async (name: string, answer: string, questions: number) => {
      console.log(`--- ${name}`);
      const p = new OpenAiProvider('o', 'test-key', { fetch: (async () => new Response(says(answer), { headers: { 'content-type': 'text/event-stream' } })) as unknown as typeof fetch, maxRetries: 0 });
      await withServer(p, async (ask) => {
        const messages: ChatMessage[] = []; let last = '';
        for (let i = 1; i <= questions; i++) {
          messages.push({ role: 'user', content: `Question ${i}` });
          const r = await ask(messages);
          const line = `HTTP ${r.status}${r.status === 200 ? '' : '  ' + r.body}`;
          if (line !== last || i === questions) console.log(`question ${String(i).padStart(2)}  ${String(messages.length).padStart(2)} messages  ${line}`);
          last = line;
          if (r.status === 200) messages.push({ role: 'assistant', content: answer });
        }
      });
    };
    await talk('short answers', 'Open Billing, then Export.', Number(process.argv[3] ?? 13));
    await talk('one answer has 4,100 characters', 'x'.repeat(4100), 3);
  },
  /** The provider is busy the whole time. How many calls does one click cause? */
  async retries() {
    for (const [name, sdk, browser] of [['only the SDK retries', 2, 1], ['the SDK and the browser retry', 2, 3], ['nobody retries', 0, 1]] as const) {
      let calls = 0;
      const p = new OpenAiProvider('o', 'test-key', { maxRetries: sdk, fetch: (async () => { calls++; return new Response('{"error":{"message":"x"}}', { status: 429, headers: { 'retry-after-ms': '20' } }); }) as unknown as typeof fetch });
      await withServer(p, async (ask) => { for (let i = 0; i < browser; i++) await ask([{ role: 'user', content: 'Hi' }]); });
      console.log(`${name.padEnd(32)} ${browser} request${browser > 1 ? 's' : ' '} to our server  →  ${calls} calls to the model`);
    }
  },
  /** What does the model still know? The same conversation, complete and trimmed. The limit is tiny here, to keep the run short. */
  async memory() {
    const c = loadConfig(); const p = new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal());
    const talk: ChatMessage[] = [
      { role: 'user', content: 'Hi, our workspace is called Bluebird. How do I export invoices?' }, { role: 'assistant', content: 'Open Billing, choose Invoices, then select Export.' },
      { role: 'user', content: 'And how do I invite a teammate?' }, { role: 'assistant', content: 'Open Settings, choose Members, then select Invite.' },
      { role: 'user', content: 'What is our workspace called?' },
    ];
    for (const [name, max] of [['complete', 24_000], ['trimmed', 150]] as const) {
      const r = recent(talk, max); let text = '', tokens = 0;
      for await (const e of p.streamText({ instructions: 'You are a concise support assistant for a SaaS product.', messages: r.messages, maxOutputTokens: 1000 })) { if (e.type === 'delta') text += e.text; else tokens = e.usage?.inputTokens ?? 0; }
      console.log(`${name.padEnd(9)} ${r.messages.length} of ${talk.length} messages, ${tokens} input tokens\n          ${JSON.stringify(text)}`);
    }
  },
};
const run = process.argv[2];
if (!run || !runs[run]) { console.error(`usage: npm run l09 -- <${Object.keys(runs).join(' | ')}>`); process.exit(1); }
await runs[run]!();
