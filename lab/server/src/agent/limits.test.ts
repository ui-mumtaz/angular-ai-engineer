import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { z } from 'zod';
import { ClaudeProvider } from '../ai/claude.provider.js';
import { ProviderError } from '../ai/provider-error.js';
import { fakeClaude, says, wants, type Round } from '../tools/fake-claude.js';
import { defineTool } from '../tools/tool.js';
import { findUser } from '../tools/who.js';
import { exportAgent } from './exports.js';
import { withRetry } from './retry.js';
import { runAgent, type AgentSpec, type RunOptions } from './run-agent.js';
import { startState, transition, type AgentEvent } from './state.js';

const anna = findUser('anna')!;
const alive = setInterval(() => {}, 1_000);
after(() => clearInterval(alive));
const list = () => wants('list_exports', {}), storage = () => wants('get_storage', {});
const run = async (rounds: Round[], limits: AgentSpec['limits'] = {}, o: RunOptions = {}, spec: Partial<AgentSpec> = {}) => {
  const c = fakeClaude(rounds); // every fake answer costs 10 + 5 tokens
  return { state: await runAgent(c.provider, { ...exportAgent, ...spec, limits }, anna, 'Why?', { audit: () => {}, retry: { baseMs: 1 }, ...o }), sent: c.sent };
};

test('limits · tokens: with room for one more call, that call has to be the answer', async () => {
  const from = { ...startState('Why?'), usage: { inputTokens: 900, outputTokens: 100 }, last: { inputTokens: 90, outputTokens: 10 } }; // the next call: about 100 in, at most 100 out
  const { state, sent } = await run([{ content: [says('That is all.')] }], { tokens: 1_300, maxOutputTokens: 100 }, { from });
  assert.equal(state.stop, 'token_limit'); assert.equal(state.text, 'That is all.'); assert.equal(sent.at(-1)!.tool_choice.type, 'none');
});
test('limits · no room at all: nothing is sent, and nothing is paid', async () => {
  const { state, sent } = await run([{ content: [says('x')] }], { tokens: 50 });
  assert.equal(state.stop, 'token_limit'); assert.equal(sent.length, 0); assert.equal(state.usage.outputTokens, 0);
});
test('limits · money works in the same way, and a model without a price can\'t start with a money limit', async () => {
  const price = (u: { outputTokens: number }) => u.outputTokens; // one dollar for each output token
  const { state, sent } = await run([{ content: [list()] }, { content: [storage()] }, { content: [says('Enough.')] }], { usd: 207, maxOutputTokens: 100 }, { price });
  assert.equal(state.stop, 'money_limit'); assert.equal(sent.length, 3); assert.ok(price(state.usage) <= 207);
  await assert.rejects(run([{ content: [says('x')] }], { usd: 1 }), /No pricing for model/);
});
test('limits · three rounds with the same call and the same result: it is going in circles', async () => {
  const { state } = await run([...Array.from({ length: 3 }, () => ({ content: [list()] })), { content: [says('I give up.')] }]);
  assert.equal(state.stop, 'no_progress'); assert.equal(state.turns, 4); assert.equal(state.text, 'I give up.');
});
test('limits · time that was used before a crash counts', async () => {
  const from = { ...startState('Why?'), ms: 59_999 };
  const { state } = await run([{ content: [list()] }], { toolMs: 50 }, { from }, { tools: [defineTool({ ...exportAgent.tools[0]!, run: () => new Promise(() => {}) })] });
  assert.equal(state.stop, 'time_limit');
});

const failing = (times: number, status: number, then: Round[]) => {
  const c = fakeClaude(then); let n = 0;
  const inner = { toolTurn: c.provider.toolTurn.bind(c.provider) };
  return { calls: () => n, provider: { name: 'claude' as const, model: 'x', toolTurn: (...a: Parameters<typeof inner.toolTurn>) => (n++ < times ? Promise.reject(new ProviderError(status === 503 ? 'unavailable' : 'bad_request', 'claude', status)) : inner.toolTurn(...a)) } as unknown as ClaudeProvider };
};
test('retry · the provider is down twice: the third try works, and the run doesn\'t notice', async () => {
  const f = failing(2, 503, [{ content: [says('Hello.')] }]), waits: number[] = [];
  const s = await runAgent(f.provider, exportAgent, anna, 'Why?', { audit: () => {}, retry: { baseMs: 4, onRetry: (_, ms) => waits.push(ms) } });
  assert.equal(s.stop, 'answered'); assert.equal(f.calls(), 3); assert.equal(s.turns, 1); assert.ok(waits[0]! <= 4 && waits[1]! >= 4 && waits[1]! <= 8);
});
test('retry · after three tries it is over, and our own mistake isn\'t repeated at all', async () => {
  for (const [status, calls] of [[503, 3], [400, 1]] as const) {
    const f = failing(9, status, []), s = await runAgent(f.provider, exportAgent, anna, 'Why?', { audit: () => {}, retry: { baseMs: 1 } });
    assert.equal(s.stop, 'failed'); assert.equal(f.calls(), calls);
  }
});
test('retry · nobody waits for a customer who left', async () => {
  const signal = AbortSignal.timeout(20), t = performance.now();
  await assert.rejects(withRetry(() => Promise.reject(new ProviderError('unavailable', 'x')), { baseMs: 60_000, signal }));
  assert.ok(performance.now() - t < 5_000);
});
test('retry · a reading tool gets a second chance, a changing tool never does', async () => {
  for (const [changes, tries, outcome] of [[undefined, 2, 'ok'], [true, 1, 'unknown_result']] as const) {
    let n = 0;
    const shaky = defineTool({ name: 'shaky', description: 'x', needs: 'exports:read', ...(changes && { changes }), input: z.object({}), run: async () => { if (n++ === 0) throw new Error('hiccup'); return { fine: true }; } });
    const quiet = console.error; console.error = () => {};
    try { const { state } = await run([{ content: [wants('shaky', {})] }, { content: [says('Ok.')] }], {}, {}, { tools: [shaky] }); assert.equal(state.trace[0]!.outcome, outcome); } finally { console.error = quiet; }
    assert.equal(n, tries);
  }
});
test('resume · a call was open when the server crashed: reading happens again, a change does not', async () => {
  for (const [changes, tries, outcome] of [[undefined, 1, 'ok'], [true, 0, 'unknown_result']] as const) {
    let n = 0;
    const tool = defineTool({ name: 'work', description: 'x', needs: 'exports:read', ...(changes && { changes }), input: z.object({}), run: async () => { n++; return { fine: true }; } });
    const open = wants('work', {}), asked: AgentEvent = { type: 'asked', calls: [{ id: open.id, name: 'work', arguments: '{}' }], items: [open], usage: { inputTokens: 10, outputTokens: 5 } };
    const { state } = await run([{ content: [says('Ok.')] }], {}, { from: transition(startState('Why?'), asked) }, { tools: [tool] });
    assert.equal(state.stop, 'answered'); assert.equal(state.trace[0]!.outcome, outcome); assert.equal(n, tries); assert.equal(state.turns, 2);
  }
});
