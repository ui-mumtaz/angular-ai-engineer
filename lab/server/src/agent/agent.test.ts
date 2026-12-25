import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { z } from 'zod';
import { fakeClaude, says, wants, type Round } from '../tools/fake-claude.js';
import { defineTool } from '../tools/tool.js';
import { findUser } from '../tools/who.js';
import { exportAgent } from './exports.js';
import { runAgent, type AgentSpec, type RunOptions } from './run-agent.js';
import { startState, transition, type AgentEvent, type AgentState } from './state.js';

const anna = findUser('anna')!, cara = findUser('cara')!;
const alive = setInterval(() => {}, 1_000); // timeout signals don't keep Node alive
after(() => clearInterval(alive));
const usage = { inputTokens: 10, outputTokens: 5 };
const list = () => wants('list_exports', {}), detail = (id: string) => wants('get_export', { export_id: id });
/** Real loop, real SDK, fake network. */
async function run(rounds: Round[], spec: Partial<AgentSpec> = {}, o: RunOptions = {}, who = anna) {
  const c = fakeClaude(rounds), events: AgentEvent[] = [];
  const state = await runAgent(c.provider, { ...exportAgent, ...spec }, who, 'Why did my export fail?', { audit: () => {}, onEvent: (e) => { events.push(e); }, ...o });
  return { state, events, sent: c.sent };
}

test('agent state · the same events always give the same state', () => {
  const events: AgentEvent[] = [
    { type: 'planned', plan: ['look'], usage }, { type: 'asked', calls: [{ id: 'c1', name: 'x', arguments: '{}' }], items: ['raw'], usage },
    { type: 'observed', results: [{ id: 'c1', output: '1' }], trace: [{ name: 'x', outcome: 'ok', ms: 1 }] }, { type: 'ended', stop: 'answered', text: 'Done.', usage },
  ];
  const s = events.reduce(transition, startState('goal', true));
  assert.deepEqual(s, events.reduce(transition, startState('goal', true)));
  assert.equal(s.phase, 'done'); assert.equal(s.turns, 3); assert.deepEqual(s.usage, { inputTokens: 30, outputTokens: 15 });
  assert.deepEqual(s.steps, [{ items: ['raw'], results: [{ id: 'c1', output: '1' }] }]); assert.ok(!('pending' in s));
});
test('agent state · an event at the wrong moment is refused', () => {
  const ended: AgentEvent = { type: 'ended', stop: 'answered', text: '' };
  assert.throws(() => transition(startState('g'), { type: 'observed', results: [], trace: [] }), /can't happen while the agent is thinking/);
  assert.throws(() => transition(transition(startState('g'), ended), ended), /while the agent is done/);
});
test('agent · it looks, decides, looks again, and then it answers', async () => {
  const { state, events, sent } = await run([{ content: [list()] }, { content: [detail('EXP-301')] }, { content: [wants('get_storage', {})] }, { content: [says('Your storage is full.')] }]);
  assert.equal(state.stop, 'answered'); assert.equal(state.text, 'Your storage is full.'); assert.equal(state.turns, 4);
  assert.deepEqual(events.map((e) => e.type), ['asked', 'observed', 'asked', 'observed', 'asked', 'observed', 'ended']);
  assert.deepEqual(state.trace.map((t) => t.name), ['list_exports', 'get_export', 'get_storage']);
  assert.equal(sent[3]!.messages.length, 7); // the question, and two messages for each round
});
test('agent · the plan is one extra call, and it travels as part of the question', async () => {
  const { state, sent } = await run([{ content: [says('{"steps":["List the exports","Read the error"]}')] }, { content: [says('Ok.')] }], { plan: true });
  assert.deepEqual(state.plan, ['List the exports', 'Read the error']); assert.equal(state.turns, 2);
  assert.ok(!sent[0]!.tools); assert.equal(sent[1]!.messages.length, 1); assert.match(sent[1]!.messages[0].content, /1\. List the exports/);
});
test('agent · it never stops asking: the last turn has no tools, and the reason is written down', async () => {
  const { state, sent } = await run([...Array.from({ length: 5 }, () => ({ content: [list()] })), { content: [says('That is all I know.')] }]);
  assert.equal(state.stop, 'turn_limit'); assert.equal(state.turns, 6); assert.equal(state.trace.length, 5);
  assert.deepEqual(sent.map((b) => b.tool_choice.type), ['auto', 'auto', 'auto', 'auto', 'auto', 'none']); assert.equal(state.text, 'That is all I know.');
});
test('agent · too many calls at once: the rest is refused, and every call gets a result', async () => {
  const { state, sent } = await run([{ content: [list(), list(), list()] }, { content: [says('Ok.')] }], { limits: { calls: 2 } });
  assert.deepEqual(state.trace.map((t) => t.outcome), ['ok', 'ok', 'over_limit']); assert.equal(state.stop, 'call_limit');
  assert.equal(sent[1]!.messages[2].content.length, 3);
});
test('agent · out of time, canceled, cut off, refused: four different reasons, and no exception', async () => {
  const slow = defineTool({ name: 'slow', description: 'x', needs: 'exports:read', input: z.object({}), run: () => new Promise(() => {}) });
  const hang = { tools: [slow] }, ask = [{ content: [wants('slow', {})] }];
  assert.equal((await run(ask, { ...hang, limits: { ms: 60 } })).state.stop, 'time_limit');
  assert.equal((await run(ask, hang, { signal: AbortSignal.timeout(60) })).state.stop, 'canceled');
  assert.equal((await run([{ content: [list()], stop: 'max_tokens' }])).state.stop, 'cut_off');
  const r = (await run([{ content: [list()], stop: 'refusal' }])).state;
  assert.equal(r.stop, 'refused'); assert.equal(r.trace.length, 0);
});
test('agent · a provider that fails ends the run, and what we already know is still there', async () => {
  const { state } = await run([{ content: [list()] }], {}, {}, anna);
  assert.equal(state.stop, 'turn_limit'); // the fake repeats its last answer; now the broken one:
  const c = fakeClaude([{ content: [list()] }]);
  const broken = { ...c.provider, name: 'claude' as const, model: 'x', toolTurn: async (req: any, s?: AbortSignal) => { if (req.steps.length) throw new Error('secret detail'); return c.provider.toolTurn(req, s); } } as any;
  const quiet = console.error, log: string[] = []; console.error = (l: string) => { log.push(l); };
  let s: AgentState; try { s = await runAgent(broken, exportAgent, anna, 'x', { audit: () => {} }); } finally { console.error = quiet; }
  assert.equal(s.stop, 'failed'); assert.equal(s.trace.length, 1); assert.ok(!log.join().includes('secret'));
});
test('agent · a step that can\'t be reported stops the run', async () => {
  let n = 0;
  await assert.rejects(run([{ content: [list()] }], {}, { onEvent: () => { n++; throw new Error('disk full'); } }), /disk full/);
  assert.equal(n, 1);
});
test('agent · another customer\'s export looks like one that does not exist', async () => {
  const { sent } = await run([{ content: [detail('EXP-301')] }, { content: [says('Ok.')] }], {}, {}, cara);
  assert.equal(sent[1]!.messages[2].content[0].content, '{"error":"export_not_found"}');
});
