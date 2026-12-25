/** Needs the course database: docker compose up -d --wait. Run: npm run test:db. It uses its own database, never the one with your data. */
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { connect, migrate } from '../db/db.js';
import { fakeClaude, findProblem, says, thinks, wants, type Round } from '../tools/fake-claude.js';
import { defineTool, runTool } from '../tools/tool.js';
import { Once } from '../tools/once.js';
import { findUser } from '../tools/who.js';
import { exportAgent } from './exports.js';
import { earlierConversations } from './memory.js';
import type { AgentSpec, RunOptions } from './run-agent.js';
import { LostRun, PgRuns, resumeOne, savedRun } from './run-store.js';
import { startState, transition, type AgentEvent } from './state.js';

const NAME = 'course_test_agent';
let pool: pg.Pool;
const anna = findUser('anna')!, ben = findUser('ben')!, quiet = { audit: () => {} };
const list = () => wants('list_exports', {}), detail = () => wants('get_export', { export_id: 'EXP-301' });
class Crash extends Error {}
/** Runs until event number `at` is saved, and then the "server" is gone. The lease is over at once. */
async function crash(rounds: Round[], at: number, spec: AgentSpec = exportAgent, who = anna) {
  const c = fakeClaude(rounds); let n = 0;
  const onEvent: RunOptions['onEvent'] = () => { if (++n === at) throw new Crash(); };
  await assert.rejects(savedRun(new PgRuns(pool, 0), 'export')(c.provider, spec, who, 'Why did it fail?', { ...quiet, onEvent }), Crash);
  await new Promise((r) => setTimeout(r, 5));
  return c;
}
const resume = (rounds: Round[], spec: AgentSpec = exportAgent, find = findUser, o = {}) => { const c = fakeClaude(rounds); return resumeOne(new PgRuns(pool), 'export', c.provider, spec, find, { ...quiet, ...o }).then((r) => ({ r, sent: c.sent })); };

before(async () => {
  const admin = connect();
  await admin.query(`drop database if exists ${NAME} with (force)`); await admin.query(`create database ${NAME}`); await admin.end();
  const url = new URL(process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course'); url.pathname = `/${NAME}`;
  pool = connect(url.href);
  await migrate(pool);
});
beforeEach(async () => { await pool.query('truncate agent_runs cascade'); });
after(async () => { await pool?.end(); });

test('saved run · every step is a row, and playing them again gives the same state', async () => {
  const runs = new PgRuns(pool), c = fakeClaude([{ content: [thinks(), list()] }, { content: [says('Storage is full.')] }]);
  const s = await savedRun(runs, 'export')(c.provider, exportAgent, anna, 'Why?', quiet);
  const { rows: [row] } = await pool.query('select * from agent_runs');
  assert.deepEqual([row.status, row.stop, row.answer, row.input_tokens, row.user_id], ['done', 'answered', 'Storage is full.', 20, 'anna']);
  const { state, steps } = await runs.load(row);
  assert.equal(steps, 3); assert.deepEqual(state, s);
});
test('resume · it continues where it stopped, and doesn\'t pay for the first steps again', async () => {
  const first = [thinks('sig_b'), wants('get_export', { export_id: 'EXP-301' })];
  await crash([{ content: [list()] }, { content: first }], 4);
  const { r, sent } = await resume([{ content: [says('Storage is full.')] }]);
  assert.equal(r!.state.stop, 'answered'); assert.equal(r!.state.turns, 3); assert.deepEqual(r!.state.trace.map((t) => t.name), ['list_exports', 'get_export']);
  assert.equal(sent.length, 1); assert.equal(findProblem(sent[0]!, [first]), undefined); // the model's message came back from the database unchanged
  assert.equal((await resume([])).r, undefined); // nothing left to do
});
test('resume · a crash after a change, before its result was saved: it isn\'t done again', async () => {
  let done = 0;
  const change = defineTool({ name: 'pay', description: 'x', needs: 'exports:read', changes: true, input: exportAgent.tools[0]!.input, run: async () => { done++; throw new Crash(); } });
  const spec = { ...exportAgent, tools: [change] };
  await crash([{ content: [wants('pay', {})] }], 1, { ...spec, tools: [change] }); done++; // it was saved that the model asked. The change itself happened, and then the power went off
  const { r, sent } = await resume([{ content: [says('A person will check it.')] }], spec);
  assert.equal(done, 1); assert.equal(r!.state.trace[0]!.outcome, 'unknown_result'); assert.match(sent[0]!.messages[2].content[0].content, /may have worked/);
});
test('resume · permissions are read again, and a user who is gone ends the run', async () => {
  await crash([{ content: [list()] }], 1);
  const { r } = await resume([{ content: [says('Sorry.')] }], exportAgent, () => ({ ...anna, can: new Set() }));
  assert.equal(r!.state.trace[0]!.outcome, 'forbidden');
  await crash([{ content: [list()] }], 1);
  const gone = await resume([], exportAgent, () => undefined);
  assert.equal(gone.r!.state.stop, 'canceled'); assert.equal(gone.sent.length, 0);
});
test('resume · the instructions of the first start are used, not the new ones', async () => {
  await crash([{ content: [list()] }], 2);
  const { sent } = await resume([{ content: [says('Ok.')] }], { ...exportAgent, instructions: 'NEW RULES' });
  assert.equal(sent[0]!.system, exportAgent.instructions);
});
test('claim · two servers, one open run: one of them gets it, and a run that is still working belongs to nobody else', async () => {
  await crash([{ content: [list()] }], 1);
  const p = fakeClaude([]).provider, got = await Promise.all([new PgRuns(pool).claim('export', p), new PgRuns(pool).claim('export', p)]);
  assert.equal(got.filter(Boolean).length, 1);
  assert.equal(await new PgRuns(pool).claim('export', p), undefined); // the new lease is still running
  assert.equal(await new PgRuns(pool).claim('export', { name: 'openai', model: 'x' }), undefined);
});
test('claim · the old server wakes up again: it can\'t write any more', async () => {
  const old = new PgRuns(pool, 0), p = fakeClaude([]).provider, id = randomUUID();
  await old.start(id, 'export', p, exportAgent, anna, 'Why?');
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((await new PgRuns(pool).claim('export', p))!.id, id);
  const event: AgentEvent = { type: 'ended', stop: 'answered', text: 'late' };
  await assert.rejects(old.append(id, 0, event, transition(startState('Why?'), event)), LostRun);
  assert.equal((await pool.query('select 1 from agent_steps')).rowCount, 0);
});
test('claim · a run that crashes every server is given up', async () => {
  await crash([{ content: [detail()] }], 1);
  await pool.query('update agent_runs set tries = 3');
  const { r, sent } = await resume([]);
  assert.equal(r!.state.stop, 'too_many_crashes'); assert.equal(sent.length, 0);
});
test('memory · everybody sees only their own conversations, and old ones can be forgotten', async () => {
  const runs = new PgRuns(pool);
  for (const [who, goal] of [[anna, 'Refund for ORD-1042'], [ben, 'How do I sign in?']] as const) await savedRun(runs, 'support')(fakeClaude([{ content: [says(`Answer: ${goal}`)] }]).provider, exportAgent, who, goal, quiet);
  const tool = earlierConversations((w, n) => runs.earlier(w, n));
  const read = async (who: typeof anna) => JSON.parse((await runTool([tool], { id: 'c', name: tool.name, arguments: '{}' }, { who, requestId: 'r', signal: new AbortController().signal, once: new Once(), audit: () => {} })).result.output).conversations.map((c: any) => c.question);
  assert.deepEqual(await read(anna), ['Refund for ORD-1042']); assert.deepEqual(await read(ben), ['How do I sign in?']); assert.deepEqual(await read(findUser('cara')!), []);
  await pool.query("update agent_runs set ended_at = now() - interval '31 days' where user_id = 'anna'");
  assert.equal(await runs.forget(30), 1); assert.equal((await pool.query('select 1 from agent_steps')).rowCount, 1);
});
