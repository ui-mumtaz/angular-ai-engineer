/**
 * Lesson 21 runs. First: docker compose up -d --wait (in lab/), then migrate. Another database: set DATABASE_URL.
 * Usage: npm run l21 -- <crash | half | memory | budget>  (real OpenAI calls)   |   <migrate | steps | two | poison | circles | nested | retry>  (no key)
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ClaudeProvider } from '../src/ai/claude.provider.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { costUsd } from '../src/ai/pricing.js';
import { loadConfig } from '../src/config.js';
import { connect, migrate } from '../src/db/db.js';
import { exportAgent } from '../src/agent/exports.js';
import { earlierConversations } from '../src/agent/memory.js';
import { runAgent, type AgentSpec } from '../src/agent/run-agent.js';
import { PgRuns, resumeOne, savedRun } from '../src/agent/run-store.js';
import type { AgentEvent, AgentState } from '../src/agent/state.js';
import { askSupport, MemoryDesk, settle, supportAgent, type Desk } from '../src/agent/support-agent.js';
import { ingest } from '../src/rag/ingest.js';
import { WordIndex } from '../src/rag/retriever.js';
import { fakeClaude, says, wants } from '../src/tools/fake-claude.js';
import { findUser } from '../src/tools/who.js';

const pool = connect(), anna = findUser('anna')!, audit = () => {}, TODAY = '2026-12-25';
/** `maxRetries: 0`: our loop repeats, so the SDK must not. */
const openai = () => { const c = loadConfig(); return new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal(), { maxRetries: 0 }); };
const pages = new WordIndex(await ingest());
const deps = (desk: Desk) => ({ search: (q: string, n: number) => pages.search(q, n), desk, today: TODAY });
const short = (s: string, n = 105) => (s.length > n ? `${s.slice(0, n)}…` : s);
const tokens = (s: AgentState) => `${s.turns} model calls, ${s.usage.inputTokens} in, ${s.usage.outputTokens} out`;
function line(e: AgentEvent): string {
  const cost = 'usage' in e && e.usage ? `  (${e.usage.inputTokens} in, ${e.usage.outputTokens} out)` : '';
  if (e.type === 'asked') return `asked     ${e.calls.map((c) => `${c.name} ${short(c.arguments, 60)}`).join(' + ')}${cost}`;
  if (e.type === 'observed') return `observed  ${e.trace.map((t) => `${t.name} → ${t.outcome}`).join(' + ')}`;
  return e.type === 'ended' ? `ended     ${e.stop}${cost}` : `planned${cost}`;
}

/** The support desk of this lesson is "another system": a small file, outside of our database. */
const DESK = join(tmpdir(), 'l21-desk.txt');
const fileDesk = (then?: () => void): Desk => ({ async add(r) { const id = `REQ-${readFileSync(DESK, 'utf8').split('\n').length}`; appendFileSync(DESK, `${id} ${r.kind} ${r.userId}\n`); then?.(); return id; } });
/** This script again, as a second process: a server that is going to die. */
const child = (mode: string) => { const r = spawnSync(process.execPath, [...process.execArgv, process.argv[1]!, 'child', mode], { encoding: 'utf8', env: process.env }); process.stdout.write(r.stdout + r.stderr); console.log(`  the process is gone, exit code ${r.status}`); };
const die = () => process.exit(137); // no catch, no finally, no goodbye
const QUESTION: Record<string, string> = { crash: 'My export of the project Atlas failed. What can I do?', half: 'Please refund order ORD-1042. I ordered the seats by mistake.' };

/** A server that dies before it can write down any step. */
class Dying extends PgRuns {
  override async append(...a: Parameters<PgRuns['append']>) { if (a[2].type === 'ended' && a[2].stop === 'too_many_crashes') return super.append(...a); throw new Error('the server crashes'); }
}

const runs: Record<string, () => Promise<void>> = {
  async migrate() { console.log('new migrations:', (await migrate(pool)).join(', ') || 'none'); },
  /** The server dies after two finished rounds. A new process continues. */
  async crash() {
    await pool.query('delete from agent_runs');
    console.log('server 1'); child('crash');
    const { rows: [before] } = await pool.query('select status, input_tokens from agent_runs'); console.log(`in the database: ${before.status}, ${before.input_tokens} input tokens paid\n\nserver 2`);
    const r = (await resumeOne(new PgRuns(pool), 'export', openai(), exportAgent, findUser, { audit, onEvent: (e) => console.log(`  ${line(e)}`) }))!;
    console.log(`  answer    ${r.state.text}\n  together  ${tokens(r.state)}`);
  },
  /** The server dies after the refund request was sent, and before anybody wrote that down. */
  async half() {
    await pool.query('delete from agent_runs'); writeFileSync(DESK, '');
    console.log('server 1'); child('half');
    console.log(`the desk now has: ${readFileSync(DESK, 'utf8').trim()}\n\nserver 2`);
    const d = deps(fileDesk()), r = (await resumeOne(new PgRuns(pool), 'support', openai(), supportAgent(d), findUser, { audit, onEvent: (e) => console.log(`  ${line(e)}`) }))!;
    const a = await settle(r.state, d, r.who!);
    console.log(`  answer    ${a.text}\n  status    ${a.status ?? '-'}\nrefund requests at the desk: ${readFileSync(DESK, 'utf8').split('\n').filter((l) => l.includes('refund')).length}`);
  },
  /** The process that dies. Its lease is over at once, so that we don't have to wait 90 seconds here. */
  async child() {
    const mode = process.argv[3]!, store = new PgRuns(pool, 0); let n = 0;
    const o = { audit, onEvent: (e: AgentEvent) => { console.log(`  ${line(e)}`); if (mode === 'crash' && ++n === 4) die(); } };
    if (mode === 'crash') await savedRun(store, 'export')(openai(), exportAgent, anna, QUESTION.crash!, o);
    else await savedRun(store, 'support')(openai(), supportAgent(deps(fileDesk(die))), anna, QUESTION.half!, o);
  },
  /** The last saved run, step by step, as a person would look at it. */
  async steps() {
    const { rows: [run] } = await pool.query('select * from agent_runs order by created_at desc limit 1');
    if (!run) return console.log('no saved run yet');
    console.log(`${run.agent}, ${run.model}, user ${run.user_id}, tries ${run.tries}, ${run.status}, ${run.stop}, ${(run.ms / 1000).toFixed(1)} s of work, $${costUsd(run.model, { inputTokens: run.input_tokens, outputTokens: run.output_tokens }).toFixed(5)}`);
    for (const s of (await pool.query('select n, event from agent_steps where run_id = $1 order by n', [run.id])).rows) console.log(`  ${s.n}  ${line(s.event)}`);
  },
  /** Two servers start at the same moment, and there is one open run. */
  async two() {
    await pool.query('delete from agent_runs'); const p = fakeClaude([]).provider;
    await new PgRuns(pool, 0).start('00000000-0000-4000-8000-000000000001', 'export', p, exportAgent, anna, 'Why?');
    await new Promise((r) => setTimeout(r, 10));
    const got = await Promise.all([1, 2].map(async (n) => [n, (await new PgRuns(pool).claim('export', p))?.id] as const));
    for (const [n, id] of got) console.log(`server ${n}: ${id ? `I take run …${id.slice(-4)}` : 'nothing to do'}`);
  },
  /** A run that kills every server that touches it. */
  async poison() {
    await pool.query('delete from agent_runs'); const p = fakeClaude([{ content: [wants('list_exports', {})] }]).provider;
    await new PgRuns(pool, 0).start('00000000-0000-4000-8000-000000000002', 'export', p, exportAgent, anna, 'Why?');
    for (let i = 1; ; i++) {
      await new Promise((r) => setTimeout(r, 10));
      const r = await resumeOne(new Dying(pool, 0), 'export', p, exportAgent, findUser, { audit }).catch((e: Error) => e);
      console.log(`restart ${i}: ${r instanceof Error ? r.message : `not started again, ${r!.state.stop}`}`);
      if (!(r instanceof Error)) break;
    }
  },
  /** The same investigation with less and less money. */
  async budget() {
    for (const usd of [0.02, 0.0022, 0.0005]) {
      const p = openai(), s = await runAgent(p, { ...exportAgent, limits: { usd } }, anna, QUESTION.crash!, { audit });
      console.log(`at most $${usd}   spent $${costUsd(p.model, s.usage).toFixed(5)}   ${s.stop}, ${s.turns} model calls, tools: ${s.trace.map((t) => t.name).join(', ') || 'none'}\n  ${s.text || '(no answer: nothing was sent)'}`);
    }
  },
  async circles() {
    const c = fakeClaude([...Array.from({ length: 3 }, () => ({ content: [wants('list_exports', {})] })), { content: [says('I could not find out more.')] }]);
    const s = await runAgent(c.provider, { ...exportAgent, limits: { turns: 50, calls: 50 } }, anna, 'Why?', { audit, onEvent: (e) => console.log(`  ${line(e)}`) });
    console.log(`allowed were 50 calls. It ended after ${s.turns}: ${s.stop}`);
  },
  /** How many requests does one question make when two layers repeat? Real SDK, and a network that always answers 503. */
  async nested() {
    for (const [name, maxRetries] of [['the SDK repeats, and our loop too', 2], ['only our loop repeats', 0]] as const) {
      let n = 0; const t = performance.now();
      const fetch = (async () => { n++; return Response.json({ type: 'error', error: { type: 'api_error', message: 'down' } }, { status: 503 }); }) as unknown as typeof globalThis.fetch;
      const s = await runAgent(new ClaudeProvider('claude-simulated', 'test-key', { fetch, maxRetries }), exportAgent, anna, 'Why?', { audit });
      console.log(`${name.padEnd(34)} ${n} requests, ${((performance.now() - t) / 1000).toFixed(1)} s, ${s.stop}`);
    }
  },
  async retry() {
    let n = 0; const good = { id: 'm', type: 'message', role: 'assistant', model: 'claude-simulated', content: [says('Hello.')], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } };
    for (const [name, bad, status] of [['down twice', 2, 503], ['our own mistake', 9, 400]] as const) {
      n = 0; console.log(name);
      const fetch = (async () => (n++ < bad ? Response.json({ type: 'error', error: { type: 'x', message: 'x' } }, { status }) : Response.json(good))) as unknown as typeof globalThis.fetch;
      const s = await runAgent(new ClaudeProvider('claude-simulated', 'test-key', { fetch, maxRetries: 0 }), exportAgent, anna, 'Why?', { audit, retry: { onRetry: (tried, ms, why) => console.log(`  try ${tried}: ${why}, waiting ${ms} ms`) } });
      console.log(`  ${s.stop} after ${n} request${n > 1 ? 's' : ''}`);
    }
  },
  /** Monday: a refund request. Tuesday: "Any news?" Without memory, with memory, and as another person. */
  async memory() {
    await pool.query('delete from agent_runs');
    const store = new PgRuns(pool), p = openai(), d = deps(new MemoryDesk()), base = supportAgent(d);
    const ask = async (user: string, question: string, spec: AgentSpec, saved = true) => {
      const who = findUser(user)!, a = await askSupport(p, d, who, question, { audit, run: (pr, _s, w, q, o) => (saved ? savedRun(store, 'support') : runAgent)(pr, spec, w, q, o) });
      console.log(`${user}: ${question}\n  tools   ${a.state.trace.map((t) => t.name).join(', ') || 'none'}\n  answer  ${a.text}${a.status ? `\n  status  ${a.status}` : ''}\n`);
    };
    const remembers = { ...base, tools: [...base.tools, earlierConversations((w, n) => store.earlier(w, n))] };
    await ask('anna', QUESTION.half!, base);
    const news = 'Hi, it is me again. What was the number of the request that I sent you before, and what was it about?';
    console.log('--- without memory'); await ask('anna', news, base, false);
    console.log('--- with memory'); await ask('anna', news, remembers); await ask('cara', news, remembers);
  },
};
if (existsSync(DESK) === false) writeFileSync(DESK, '');
const run = runs[process.argv[2] ?? ''];
try { if (!run) console.log(`Choose one: ${Object.keys(runs).filter((r) => r !== 'child').join(', ')}`); else await run(); } finally { await pool.end(); }
