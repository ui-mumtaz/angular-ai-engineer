import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { z } from 'zod';
import type { ToolCall } from '../ai/contract.js';
import { OpenAiProvider } from '../ai/openai.provider.js';
import { ProviderError } from '../ai/provider-error.js';
import { answerWithTools } from './answer-with-tools.js';
import { getOrder, orderTools } from './orders.js';
import { Once } from './once.js';
import { defineTool, runTool, type ToolContext } from './tool.js';
import { findUser } from './who.js';

const anna = findUser('anna')!;

// Real SDK, fake network: each fake answer is what the Responses API sends for one round.
type Call = [name: string, args: object | string];
let ids = 0;
const calls = (...list: Call[]) => [{ type: 'reasoning', id: 'rs_1', summary: [], encrypted_content: 'x' }, ...list.map(([name, args]) => ({ type: 'function_call', id: `fc_${++ids}`, call_id: `call_${ids}`, name, arguments: typeof args === 'string' ? args : JSON.stringify(args), status: 'completed' }))];
const says = (text: string) => [{ type: 'message', role: 'assistant', id: 'msg_1', status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] }];
function model(rounds: object[][], status = 'completed') {
  const sent: any[] = [];
  const fetch = (async (_u: unknown, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    const output = rounds[Math.min(sent.length, rounds.length) - 1];
    return Response.json({ id: 'r', object: 'response', model: 'o', status, incomplete_details: status === 'completed' ? null : { reason: 'max_output_tokens' }, output, usage: { input_tokens: 10, output_tokens: 5 } });
  }) as unknown as typeof globalThis.fetch;
  return { sent, provider: new OpenAiProvider('o', 'test-key', { fetch, maxRetries: 0 }) };
}
// Timeout signals don't keep Node alive. A server has open connections for that, a test with a hanging tool has nothing.
const alive = setInterval(() => {}, 1_000);
after(() => clearInterval(alive));
const ask = [{ role: 'user' as const, content: 'Where is ORD-1042?' }];
const ctx: ToolContext = { who: anna, requestId: 'r1', signal: new AbortController().signal, once: new Once(), audit: () => {} };
const call = (name: string, args: unknown): ToolCall => ({ id: 'c1', name, arguments: typeof args === 'string' ? args : JSON.stringify(args) });
const run = async (c: ToolCall, who = ctx) => { const r = await runTool(orderTools, c, who); return { outcome: r.outcome, output: JSON.parse(r.result.output) }; };

test('tools · the model gets strict schemas, and every tool field is required', async () => {
  const m = model([says('Hi')]);
  await answerWithTools(m.provider, orderTools, anna, ask);
  assert.deepEqual(m.sent[0].tools.map((t: any) => [t.type, t.name, t.strict, t.parameters.additionalProperties, t.parameters.required]),
    [['function', 'get_order', true, false, ['order_id']], ['function', 'list_orders', true, false, ['limit']]]);
  assert.equal(m.sent[0].tool_choice, 'auto'); assert.equal(m.sent[0].store, false);
});
test('tools · our result goes back with the same call id, after everything that the model sent', async () => {
  const first = calls(['get_order', { order_id: 'ORD-1042' }]);
  const m = model([first, says('It is being processed.')]);
  const a = await answerWithTools(m.provider, orderTools, anna, ask);
  assert.equal(a.text, 'It is being processed.'); assert.equal(a.turns, 2); assert.deepEqual(a.usage, { inputTokens: 20, outputTokens: 10 });
  const [question, reasoning, theirCall, ours] = m.sent[1].input;
  assert.equal(question.content, ask[0]!.content); assert.equal(reasoning.encrypted_content, 'x');
  assert.equal(ours.type, 'function_call_output'); assert.equal(ours.call_id, theirCall.call_id);
  assert.equal(JSON.parse(ours.output).status, 'processing');
});
test('tools · two calls in one round get two results, in one new request', async () => {
  const m = model([calls(['get_order', { order_id: 'ORD-1042' }], ['get_order', { order_id: 'ORD-1038' }]), says('Done.')]);
  const a = await answerWithTools(m.provider, orderTools, anna, ask);
  assert.equal(m.sent.length, 2); assert.deepEqual(a.trace.map((t) => t.outcome), ['ok', 'ok']);
  assert.equal(m.sent[1].input.filter((i: any) => i.type === 'function_call_output').length, 2);
});
test('tools · an unknown tool, bad arguments and broken JSON become results, and nothing runs', async () => {
  let ran = 0;
  const spy = defineTool({ name: 'spy', description: 'x', needs: 'orders:read', input: z.object({ n: z.number() }), run: async () => { ran++; } });
  for (const [c, outcome] of [[call('delete_all', {}), 'unknown_tool'], [call('spy', { n: 'one' }), 'invalid_arguments'], [call('spy', '{"n":'), 'invalid_arguments']] as const) {
    assert.equal((await runTool([spy], c, ctx)).outcome, outcome);
  }
  assert.equal(ran, 0);
  assert.deepEqual((await run(call('get_order', { order_id: '1042' }))).output.fields?.length, 1);
});
test('tools · another customer\'s order looks exactly like one that does not exist', async () => {
  const other = await run(call('get_order', { order_id: 'ORD-1040' }));
  assert.deepEqual(other, await run(call('get_order', { order_id: 'ORD-9999' })));
  assert.deepEqual(other.output, { error: 'order_not_found' });
  assert.equal((await run(call('get_order', { order_id: 'ORD-1040' }), { ...ctx, who: findUser('cara')! })).output.status, 'refunded');
});
test('tools · no result contains the customer id', async () => {
  for (const c of [call('get_order', { order_id: 'ORD-1042' }), call('list_orders', { limit: 3 })]) assert.ok(!JSON.stringify((await run(c)).output).includes('cus_'));
});
test('tools · a tool that breaks tells the model "failed", and no internal message', async () => {
  const broken = defineTool({ name: 'broken', description: 'x', needs: 'orders:read', input: z.object({}), run: async () => { throw new Error('db password is hunter2'); } });
  const quiet = console.error; const logged: string[] = []; console.error = (l: string) => { logged.push(l); };
  try { const r = await runTool([broken], call('broken', {}), ctx); assert.equal(r.outcome, 'failed'); assert.equal(r.result.output, '{"error":"failed"}'); } finally { console.error = quiet; }
  assert.ok(!logged.join().includes('hunter2'));
});
test('tools · a tool that hangs is given up, and the model hears about it', async () => {
  const hangs = defineTool({ name: 'hangs', description: 'x', needs: 'orders:read', input: z.object({}), run: () => new Promise(() => {}) });
  assert.equal((await runTool([hangs], call('hangs', {}), ctx, 20)).outcome, 'timeout');
});
test('tools · a model that never stops asking is stopped after 5 calls, and has to answer', async () => {
  const m = model([...Array.from({ length: 5 }, () => calls(['list_orders', { limit: 1 }])), says('That is all I know.')]);
  const a = await answerWithTools(m.provider, orderTools, anna, ask);
  assert.equal(a.trace.length, 5); assert.equal(m.sent.at(-1).tool_choice, 'none'); assert.equal(a.text, 'That is all I know.');
});
test('tools · one round with 7 calls: 5 run, 2 are refused, all 7 get a result', async () => {
  const m = model([calls(...Array.from({ length: 7 }, (): Call => ['list_orders', { limit: 1 }])), says('Ok.')]);
  const a = await answerWithTools(m.provider, orderTools, anna, ask);
  assert.deepEqual(a.trace.map((t) => t.outcome), ['ok', 'ok', 'ok', 'ok', 'ok', 'over_limit', 'over_limit']);
  assert.equal(m.sent[1].input.filter((i: any) => i.type === 'function_call_output').length, 7);
});
test('tools · an answer that was cut off never runs its calls', async () => {
  const m = model([calls(['get_order', { order_id: 'ORD-1042' }])], 'incomplete');
  const a = await answerWithTools(m.provider, orderTools, anna, ask);
  assert.equal(a.finish, 'length'); assert.equal(a.trace.length, 0); assert.equal(m.sent.length, 1);
});
test('tools · the whole answer has one deadline', async () => {
  const slow = defineTool({ name: 'slow', description: 'x', needs: 'orders:read', input: z.object({}), run: () => new Promise(() => {}) });
  const m = model([calls(['slow', {}])]);
  await assert.rejects(answerWithTools(m.provider, [slow], anna, ask, { totalMs: 30 }), (e) => e instanceof ProviderError && e.kind === 'timeout');
});
