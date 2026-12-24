import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { claudeTool } from '../ai/claude.provider.js';
import { ProviderError } from '../ai/provider-error.js';
import { answerWithTools } from './answer-with-tools.js';
import { findProblem, fakeClaude, says, thinks, wants } from './fake-claude.js';
import { listOrders, orderTools } from './orders.js';
import { findUser } from './who.js';

const anna = findUser('anna')!;

const ask = [{ role: 'user' as const, content: 'Where is ORD-1042?' }];
const order = (id: string) => wants('get_order', { order_id: id });

test('claude tools · the same loop and the same tools answer a question', async () => {
  const c = fakeClaude([{ content: [thinks(), order('ORD-1042')] }, { content: [says('It is being processed.')] }]);
  const a = await answerWithTools(c.provider, orderTools, anna, ask);
  assert.equal(a.text, 'It is being processed.'); assert.equal(a.finish, 'complete'); assert.equal(a.turns, 2);
  assert.deepEqual(a.trace.map((t) => [t.name, t.outcome]), [['get_order', 'ok']]); assert.deepEqual(a.usage, { inputTokens: 20, outputTokens: 10 });
});
test('claude tools · the model\'s message goes back unchanged, thinking block included, then our result', async () => {
  const first = [thinks('sig_abc'), says('Let me check.'), order('ORD-1042')];
  const c = fakeClaude([{ content: first }, { content: [says('Ok.')] }]);
  await answerWithTools(c.provider, orderTools, anna, ask);
  const [question, theirs, ours] = c.sent[1]!.messages;
  assert.equal(question.role, 'user'); assert.deepEqual(theirs, { role: 'assistant', content: first });
  assert.equal(ours.role, 'user'); assert.equal(ours.content[0].type, 'tool_result'); assert.equal(ours.content[0].tool_use_id, first[2]!.id);
  assert.ok(!('is_error' in ours.content[0]));
});
test('claude tools · two calls get two results in one message', async () => {
  const first = [thinks(), order('ORD-1042'), order('ORD-1038')];
  const c = fakeClaude([{ content: first }, { content: [says('Ok.')] }]);
  await answerWithTools(c.provider, orderTools, anna, ask);
  assert.equal(c.sent[1]!.messages.length, 3); assert.equal(c.sent[1]!.messages[2].content.length, 2);
  assert.equal(findProblem(c.sent[1]!, [first]), undefined);
});
test('claude tools · a call that failed is marked as an error, "not found" is a normal answer', async () => {
  const c = fakeClaude([{ content: [order('1042'), order('ORD-9999'), wants('delete_all', {})] }, { content: [says('Ok.')] }]);
  const a = await answerWithTools(c.provider, orderTools, anna, ask);
  assert.deepEqual(a.trace.map((t) => t.outcome), ['invalid_arguments', 'ok', 'unknown_tool']);
  assert.deepEqual(c.sent[1]!.messages[2].content.map((b: any) => b.is_error ?? false), [true, false, true]);
});
test('claude tools · number limits leave the schema and move into the description', () => {
  const { limit } = (claudeTool(listOrders).input_schema as any).properties;
  assert.equal(limit.type, 'integer'); assert.ok(!('minimum' in limit) && !('maximum' in limit));
  assert.match(limit.description, /minimum: 1, maximum: 10/);
  assert.equal(findProblem({ tools: orderTools.map(claudeTool), messages: [] }), undefined);
  assert.match(findProblem({ tools: [{ name: 'raw', strict: true, input_schema: z.toJSONSchema(listOrders.input) }], messages: [] })!.rule, /minimum/);
});
test('claude tools · so our own check still catches a limit of 500', async () => {
  const c = fakeClaude([{ content: [wants('list_orders', { limit: 500 })] }, { content: [says('Ok.')] }]);
  assert.equal((await answerWithTools(c.provider, orderTools, anna, ask)).trace[0]!.outcome, 'invalid_arguments');
});
test('claude tools · calls run only after "tool_use", never after another reason', async () => {
  for (const [stop, finish] of [['max_tokens', 'length'], ['refusal', 'blocked'], ['schema_enforcement_failed', 'unknown'], ['pause_turn', 'unknown'], ['some_new_reason', 'unknown']] as const) {
    const c = fakeClaude([{ content: [order('ORD-1042')], stop }]);
    const a = await answerWithTools(c.provider, orderTools, anna, ask);
    assert.equal(a.finish, finish, stop); assert.equal(a.trace.length, 0, stop); assert.equal(c.sent.length, 1, stop);
  }
});
test('claude tools · after 5 calls it has to answer: tool_choice none, and the tools are still listed', async () => {
  const c = fakeClaude([...Array.from({ length: 5 }, () => ({ content: [wants('list_orders', { limit: 1 })] })), { content: [says('That is all.')] }]);
  const a = await answerWithTools(c.provider, orderTools, anna, ask);
  assert.equal(a.trace.length, 5); assert.deepEqual(c.sent.at(-1)!.tool_choice, { type: 'none' }); assert.equal(c.sent.at(-1)!.tools.length, 2);
});
test('claude tools · a request that breaks a rule is our bug: bad_request, and no retry', async () => {
  const c = fakeClaude([{ content: [says('never')] }]);
  const items = [thinks(), order('ORD-1042')];
  await assert.rejects(c.provider.toolTurn({ instructions: 'x', messages: ask, tools: orderTools, steps: [{ items, results: [] }], mayCall: true, maxOutputTokens: 100 }),
    (e) => e instanceof ProviderError && e.kind === 'bad_request');
  assert.equal(c.sent.length, 1);
});
test('claude tools · the quiet mistakes: no error, so only our own check finds them', () => {
  const first = [thinks(), order('ORD-1042'), order('ORD-1038')];
  const [r1, r2] = first.slice(1).map((b) => ({ type: 'tool_result', tool_use_id: b.id, content: '{}' }));
  const talk = (theirs: object[], ...ours: object[][]) => ({ messages: [...ask, { role: 'assistant', content: theirs }, ...ours.map((content) => ({ role: 'user', content }))] });
  assert.equal(findProblem(talk(first, [r1!, r2!]), [first]), undefined);
  assert.match(findProblem(talk(first, [r1!], [r2!]), [first])!.effect, /no error/);
  assert.match(findProblem(talk(first.slice(1), [r1!, r2!]), [first])!.effect, /no error/);
  assert.equal(findProblem(talk(first, [r1!]), [first])!.effect, 'HTTP 400');
  assert.equal(findProblem(talk(first, [{ type: 'text', text: 'Here:' }, r1!, r2!]), [first])!.effect, 'HTTP 400');
});
