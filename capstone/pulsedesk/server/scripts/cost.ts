/** What does PulseDesk cost? Real questions of three people, and then the bill from our own ledger. Usage: npm run cost   (about one cent) */
import { modelsFrom } from '../src/ai/desk-ai.js';
import { loadConfig } from '../src/config.js';
import { assistantCases } from '../src/evals/cases.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { freshDatabase, startDesk } from '../src/testing/parts.js';
import { RateLimit } from '../src/usage/rate-limit.js';

const c = loadConfig(), embedder = new OpenAiEmbedder(c.OPENAI_API_KEY!.reveal()), { pool, drop } = await freshDatabase('test_cost', embedder), log = console.log; console.log = () => {};
const d = await startDesk(pool, modelsFrom(c), { embedder, limit: new RateLimit({ burst: 500, perMinute: 500 }) });
try {
  const cases = (await assistantCases()).filter((x) => !['own-document', 'document-attack'].includes(x.id)), people = Object.fromEntries(await Promise.all(['anna', 'ben', 'cara', 'dana'].map(async (id) => [id, await d.as(id)] as const)));
  const ms: number[] = []; let next = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { while (next < cases.length) { const { who, question } = cases[next++]!.input, t = performance.now(); await people[who]!.ask(question); ms.push(performance.now() - t); } }));
  const tickets = await Promise.all(['How many days do I have for a refund?', 'The page stays white since this morning.', 'What does an extra seat cost?', 'Please add dark mode.', 'We were charged twice.'].map(async (text) => (await people.cara!.send('POST', '/api/tickets', { text, requestId: crypto.randomUUID() })).body.id.slice(2)));
  await d.idle(); await d.tickets.triageOpen();
  await Promise.all(tickets.slice(0, 3).map((t) => people.dana!.send('POST', `/api/tickets/${t}/draft`)));
  await Promise.all(['How long do you keep my data?', 'What is the API limit?', 'Can a viewer change a project?'].map((question) => people.ben!.send('POST', '/api/knowledge/ask', { question })));
  const rows = (await pool.query(`select feature, count(*)::int calls, avg(input_tokens)::int tokens_in, round(100.0 * sum(coalesce(cached_tokens, 0)) / nullif(sum(input_tokens), 0))::int cached_percent, avg(output_tokens)::int tokens_out,
    sum(coalesce(cost_usd, reserved_usd))::float usd, percentile_cont(0.5) within group (order by ms)::int p50, percentile_cont(0.95) within group (order by ms)::int p95 from usage_events group by feature order by usd desc`)).rows;
  log('feature     calls  tokens in  cached  tokens out        USD  typical ms  slow ms');
  for (const r of rows) log(`${r.feature.padEnd(10)} ${String(r.calls).padStart(6)} ${String(r.tokens_in).padStart(10)} ${`${r.cached_percent ?? 0}%`.padStart(7)} ${String(r.tokens_out ?? 0).padStart(11)} ${r.usd.toFixed(6).padStart(10)} ${String(r.p50).padStart(11)} ${String(r.p95).padStart(8)}`);
  const of = (f: string) => rows.find((r) => r.feature === f)?.usd ?? 0, sorted = ms.sort((a, b) => a - b);
  const each = (of('assistant') + of('search')) / cases.length, ticket = of('triage') / Number((await pool.query('select count(*) from tickets where triage_tries > 0')).rows[0].count), draft = of('draft') / 3;
  log(`\none question to the assistant  ${each.toFixed(6)} USD   ${(rows.find((r) => r.feature === 'assistant')!.calls / cases.length).toFixed(1)} calls   typical ${(sorted[Math.floor(sorted.length / 2)]! / 1000).toFixed(1)} s, slowest ${(sorted.at(-1)! / 1000).toFixed(1)} s`);
  log(`sorting one ticket              ${ticket.toFixed(6)} USD\none draft for our team          ${draft.toFixed(6)} USD`);
  const day = 1_000 * each + 200 * ticket + 100 * draft;
  log(`\nan example, calculated and not measured: 1,000 questions, 200 tickets and 100 drafts a day = ${day.toFixed(2)} USD a day, ${(day * 30).toFixed(0)} USD in 30 days, for the model only`);
  log(`the daily limit of ${c.DAILY_USD} USD for one customer is enough for about ${Math.floor(c.DAILY_USD / each)} questions`);
} finally { await d.stop(); await drop(); }
