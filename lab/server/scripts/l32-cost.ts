/** Lesson 32 runs. Usage: npm run l32 -- <cache | latency | effort | parallel | similar | report>  (real OpenAI calls)   |   <race | retries | breaker | flood>  (no model, no key).
 *  `report` and `race` need the database: set DATABASE_URL to a database of your own. */
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { readFile } from 'node:fs/promises';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { AiProvider } from '../src/ai/contract.js';
import { ClaudeProvider } from '../src/ai/claude.provider.js';
import { FallbackProvider } from '../src/ai/fallback.provider.js';
import { MockClaudeProvider } from '../src/ai/mock-claude.provider.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { costUsd } from '../src/ai/pricing.js';
import { answerQuestion } from '../src/answer/answer.service.js';
import { loadConfig } from '../src/config.js';
import { connect, migrate } from '../src/db/db.js';
import { checkTriage, triageCases } from '../src/evals/cases.js';
import { percent } from '../src/evals/gate.js';
import { runEval, scores } from '../src/evals/run.js';
import { createApp } from '../src/http/app.js';
import { prompts } from '../src/prompts/registry.js';
import { askKnowledge } from '../src/rag/ask.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { ingest } from '../src/rag/ingest.js';
import { WordIndex } from '../src/rag/retriever.js';
import { similarity } from '../src/rag/vector-index.js';
import { MOCK_TRIAGE, TicketTriage } from '../src/triage/triage.schema.js';
import { applyRules, triageTicket } from '../src/triage/triage.service.js';
import { BreakerProvider } from '../src/usage/breaker.provider.js';
import { BudgetError, UsageLedger } from '../src/usage/ledger.js';
import { MeteredProvider } from '../src/usage/metered.provider.js';
import { openAiUsage } from '../src/usage/tokens.js';

const MODEL = 'gpt-6-luna';
const key = () => loadConfig().OPENAI_API_KEY!.reveal();
const live = () => new OpenAiProvider(MODEL, key(), { maxRetries: 1 });
const usd = (n: number) => n.toFixed(6);
const at = (list: number[], p: number) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.ceil(list.length * p) - 1)]!;
const timed = async <T>(f: () => Promise<T>) => { const t = performance.now(); const r = await f(); return { r, ms: Math.round(performance.now() - t) }; };
const db = async () => { const url = process.env.DATABASE_URL; if (!url || url.endsWith('/course')) throw new Error('Set DATABASE_URL to a database of your own'); const pool = connect(url); await migrate(pool); return pool; };

const runs: Record<string, () => Promise<void>> = {
  /** All help pages in every request. The same five questions, first as one text, then with a mark after the stable part. */
  async cache() {
    const p = live(), pages = [...(await ingest()).map((x) => `${x.title}: ${x.section}\n${x.text}`), await readFile(new URL('../../knowledge-long/security-handbook.md', import.meta.url), 'utf8')].join('\n\n');
    const questions = ['How long can I get a refund for a yearly plan?', 'What does an extra seat cost?', 'Can your employees read my projects?', 'Who can invite a colleague?', 'How long do you keep backups?'];
    const instructions = 'Answer the customer from the help pages, in one sentence.';
    for (const mark of [false, true]) {
      const stable = `Help pages, version ${randomUUID()}\n\n${pages}\n\n`; let sum = 0; // a new version, so nothing is left from an earlier run
      console.log(mark ? '\nwith a mark after the help pages' : 'one text, the question at the end');
      for (const q of questions) {
        const { r, ms } = await timed(() => p.generateText(mark ? { instructions, stable, input: `Question: ${q}`, maxOutputTokens: 1_000 } : { instructions, input: `${stable}Question: ${q}`, maxOutputTokens: 1_000 }));
        const u = r.usage!, cost = costUsd(MODEL, { ...u, outputTokens: 0 }); sum += cost;
        console.log(`  in ${u.inputTokens}   cached ${String(u.cachedInputTokens ?? 0).padStart(4)}   written ${String(u.cacheWriteTokens ?? 0).padStart(4)}   input cost ${usd(cost)}   ${ms} ms`);
      }
      console.log(`  input cost of all five: ${usd(sum)} USD`);
    }
    console.log(`\nwithout any caching, each 1,000 input tokens cost ${usd(costUsd(MODEL, { inputTokens: 1_000, outputTokens: 0 }))} USD`);
  },
  /** What makes a call slow: a lot to read, or a lot to write? */
  async latency() {
    const client = new OpenAI({ apiKey: key(), maxRetries: 0 }), filler = 'The customer opened the settings, looked at the list of members, and closed the page again. '.repeat(330);
    for (const [name, input] of [['short in, short out', 'Reply with the word yes.'], ['long in, short out', `${filler}\nReply with the word yes.`], ['short in, long out', 'Write a help page of about 400 words on how to invite a colleague.']] as const) {
      const ms: number[] = [], first: number[] = []; let u: OpenAI.Responses.ResponseUsage | undefined;
      for (let i = 0; i < 6; i++) {
        const t = performance.now(); let f = 0;
        const s = await client.responses.create({ model: MODEL, input: `${i}${randomUUID().slice(0, 4)} ${input}`, reasoning: { effort: 'none' }, max_output_tokens: 1_500, stream: true, store: false });
        for await (const e of s) { if (e.type === 'response.output_text.delta') f ||= performance.now() - t; if (e.type === 'response.completed') u = e.response.usage!; }
        ms.push(performance.now() - t); first.push(f);
      }
      console.log(`${name.padEnd(20)} in ${String(u!.input_tokens).padStart(5)}   out ${String(u!.output_tokens).padStart(4)}   first text ${Math.round(at(first, 0.5))} ms   complete ${Math.round(at(ms, 0.5))} ms   slowest ${Math.round(Math.max(...ms))} ms`);
    }
  },
  /** Less thinking is cheaper and faster. Is it still good enough? The cases from lesson 31 know. */
  async effort() {
    const client = new OpenAI({ apiKey: key(), maxRetries: 1 }), cases = await triageCases(), prompt = prompts['ticket-triage'][0]!;
    for (const effort of ['medium', 'low', 'none'] as const) {
      const ms: number[] = []; let cost = 0, out = 0;
      const rows = await runEval(cases, async (ticket) => {
        const { r, ms: t } = await timed(() => client.responses.parse({ model: MODEL, instructions: prompt.instructions, input: prompt.input({ ticket }), reasoning: { effort }, max_output_tokens: 1_000, store: false, text: { format: zodTextFormat(TicketTriage, 'ticket_triage') } }));
        ms.push(t); const u = openAiUsage(r.usage)!; cost += costUsd(MODEL, u); out += u.outputTokens;
        return applyRules(ticket, r.output_parsed!);
      }, checkTriage, { repeats: 2 });
      const s = scores(rows), bad = rows.filter((r) => r.critical.some((c) => r.checks[c] && r.checks[c].passed < r.checks[c].of)).map((r) => r.id);
      console.log(`${effort.padEnd(7)} out ${String(Math.round(out / ms.length)).padStart(3)} tokens   half under ${at(ms, 0.5)} ms   95% under ${at(ms, 0.95)} ms   1,000 tickets ${(cost / ms.length * 1_000).toFixed(3)} USD   refund ${percent(s.refundRequested!)}   category ${percent(s.category!)}   priority ${percent(s.priority!)}   critical failed: ${bad.join(', ') || 'none'}`);
    }
  },
  async parallel() {
    const p = live(), ask = (input: string) => p.generateText({ instructions: 'Answer in one sentence.', input, maxOutputTokens: 1_000 }), list = ['Summarize: the export is stuck at 99%.', 'Translate to German: we are working on it.', 'Is this customer angry? "Third time I write!!!"'];
    const one = await timed(async () => { for (const x of list) await ask(x); }), all = await timed(() => Promise.all(list.map(ask)));
    console.log(`one after the other ${one.ms} ms\nat the same time    ${all.ms} ms`);
  },
  /** "Almost the same question" as a cache key? Look at the pairs before you try it. */
  async similar() {
    const pairs = [['How long can I get a refund for a yearly plan?', 'How long can I get a refund for a monthly plan?'], ['Can I add a seat on the Team plan?', 'Can I add a seat on the Starter plan?'], ['How do I turn on two-step sign-in?', 'How do I turn off two-step sign-in?'], ['How long can I get a refund for a yearly plan?', 'We pay once a year. Until when can we have our money back?'], ['What does an extra seat cost?', 'How much is one more seat?']] as const;
    const { vectors: v } = await new OpenAiEmbedder(key()).embed(pairs.flat());
    pairs.forEach(([a, b], i) => console.log(`${similarity(v[2 * i]!, v[2 * i + 1]!).toFixed(2)}   ${a}   |   ${b}`));
  },
  /** Real calls through the ledger, then one SQL query. */
  async report() {
    const pool = await db(), ledger = new UsageLedger(pool, () => 0.05), index = new WordIndex(await ingest());
    await pool.query('truncate usage_events');
    const as = (customerId: string, feature: string) => new MeteredProvider(live(), ledger, { customerId, feature });
    for (const q of ['How long can I get a refund for a yearly plan?', 'What does an extra seat cost?', 'How do I invite a colleague?']) await askKnowledge(as('cus_a', 'help_answer'), index, q);
    for (const c of (await triageCases()).slice(0, 4)) await triageTicket(as('cus_a', 'triage'), c.input);
    await answerQuestion(as('cus_b', 'support_answer'), 'Can I add a teammate?');
    for await (const e of as('cus_b', 'chat').streamText({ instructions: 'Answer in 4 sentences.', messages: [{ role: 'user', content: 'How do I prepare a good bug report?' }], maxOutputTokens: 1_000 })) void e;
    for await (const e of as('cus_b', 'chat').streamText({ instructions: 'Answer in 4 sentences.', messages: [{ role: 'user', content: 'How do I prepare a good bug report?' }], maxOutputTokens: 1_000 })) if (e.type === 'delta') break; // the reader leaves
    const { rows } = await pool.query(`select customer_id, feature, count(*)::int calls, sum(input_tokens)::int tokens_in, sum(output_tokens)::int tokens_out,
      sum(coalesce(cost_usd, reserved_usd))::float8::numeric(12,6) usd, percentile_disc(0.5) within group (order by ms) half_under_ms, count(*) filter (where status <> 'done')::int without_bill
      from usage_events group by 1, 2 order by usd desc`);
    console.table(rows); await pool.end();
  },
  /** Ten requests at the same moment, a budget for three. First with "read, then call", then with a reservation. The model is a timer. */
  async race() {
    const pool = await db(), each = 0.0005, budget = 0.0016; let calls = 0;
    const slow = { name: 'openai', model: MODEL, generateText: async () => { calls++; await new Promise((r) => setTimeout(r, 1_500)); return { text: 'ok', finish: 'complete', usage: { inputTokens: 0, outputTokens: 1_000 } }; } } as unknown as AiProvider;
    await pool.query('truncate usage_events');
    await Promise.all(Array.from({ length: 10 }, async () => {
      const used = Number((await pool.query("select coalesce(sum(cost_usd), 0) used from usage_events where customer_id = 'cus_a'")).rows[0].used);
      if (used + each > budget) return;
      await slow.generateText({ instructions: '', input: '', maxOutputTokens: 1_000 });
      await pool.query("insert into usage_events (customer_id, feature, provider, model, status, reserved_usd, cost_usd) values ('cus_a', 'race', 'openai', $1, 'done', 0, $2)", [MODEL, each]);
    }));
    const spent = async () => Number((await pool.query('select sum(coalesce(cost_usd, reserved_usd)) used from usage_events')).rows[0].used).toFixed(4);
    console.log(`budget ${budget} USD, ${each} USD for each call\nread, then call      ${calls} calls, ${await spent()} USD`);
    await pool.query('truncate usage_events'); calls = 0; let refused = 0;
    const p = new MeteredProvider(slow, new UsageLedger(pool, () => budget), { customerId: 'cus_a', feature: 'race' });
    await Promise.all(Array.from({ length: 10 }, () => p.generateText({ instructions: '', input: '', maxOutputTokens: 1_000 }).catch((e) => { if (e instanceof BudgetError) refused++; else throw e; })));
    console.log(`reserve, then call   ${calls} calls, ${await spent()} USD, ${refused} refused`); await pool.end();
  },
  /** Real SDK, fake network that always says 503. How many requests leave our server for one question? */
  async retries() {
    let n = 0; const down = (async () => { n++; return Response.json({ error: { message: 'down' } }, { status: 503, headers: { 'retry-after-ms': '1' } }); }) as unknown as typeof fetch;
    const p = new OpenAiProvider(MODEL, 'test-key', { fetch: down }), ask = () => p.generateText({ instructions: '', input: 'Hi', maxOutputTokens: 10 });
    await ask().catch(() => {}); console.log(`SDK alone (2 retries)                         ${n} requests`);
    n = 0; for (let i = 0; i < 3; i++) await ask().catch(() => {}); console.log(`our own loop with 3 tries around it           ${n} requests`);
    n = 0; for (let b = 0; b < 3; b++) for (let i = 0; i < 3; i++) await ask().catch(() => {}); console.log(`and a job queue that repeats that 3 times     ${n} requests`);
    let waited = 0, m = 0; const busy = (async () => (++m === 1 ? Response.json({ error: { message: 'slow down' } }, { status: 429, headers: { 'retry-after': '2' } }) : Response.json({ id: 'r', object: 'response', status: 'completed', model: MODEL, output: [] }))) as unknown as typeof fetch;
    waited = (await timed(() => new OpenAiProvider(MODEL, 'test-key', { fetch: busy }).generateText({ instructions: '', input: 'Hi', maxOutputTokens: 10 }))).ms; console.log(`429 with "wait 2 seconds": the SDK waited      ${waited} ms, ${m} requests`);
  },
  /** Real SDKs, fake network: OpenAI never answers, Claude is fine. Timeout 1 s instead of 10 s, so that it doesn't take minutes. */
  async breaker() {
    const never = ((_u: unknown, i: RequestInit) => new Promise((_ok, no) => i.signal!.addEventListener('abort', () => no(new Error('aborted'))))) as unknown as typeof fetch;
    const fine = (async () => Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'claude-simulated', stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 10, output_tokens: 5 } })) as unknown as typeof fetch;
    const make = () => new OpenAiProvider(MODEL, 'test-key', { fetch: never, timeoutMs: 1_000, maxRetries: 1 }), claude = new ClaudeProvider('claude-simulated', 'test-key', { fetch: fine });
    for (const [name, first] of [['fallback only', make()], ['with a breaker', new BreakerProvider(make())]] as const) {
      const p = new FallbackProvider(first, claude), ms: number[] = [];
      for (let i = 0; i < 6; i++) ms.push((await timed(() => p.generateText({ instructions: '', input: 'Hi', maxOutputTokens: 10 }))).ms);
      console.log(`${name.padEnd(15)} six customers waited ${ms.join(', ')} ms`);
    }
  },
  /** Our real server with the fixed development answers. */
  async flood() {
    const server = createApp(new MockClaudeProvider(MOCK_TRIAGE), undefined, () => {}).listen(0); await new Promise((r) => server.once('listening', r));
    const log = console.log; console.log = () => {};
    const all = await Promise.all(Array.from({ length: 50 }, () => fetch(`http://localhost:${(server.address() as AddressInfo).port}/api/answer`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"question":"Hi"}' })));
    console.log = log; const no = all.filter((r) => r.status === 429);
    console.log(`50 requests at once: ${all.filter((r) => r.ok).length} answered, ${no.length} refused with 429, Retry-After ${no[0]?.headers.get('retry-after')} s`); server.close();
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
