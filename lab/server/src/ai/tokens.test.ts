import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ContextBudgetError, fitToBudget, type CountTokens } from './context-budget.js';
import type { ChatMessage } from './contract.js';
import { costUsd } from './pricing.js';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-12, `${a} != ${b}`);

test('cost adds input and output at their own prices', () => {
  near(costUsd('gpt-6-luna', { inputTokens: 1_000, outputTokens: 1_000 }), 0.0006);
});

test('cached input is billed at the cached price', () => {
  near(costUsd('gpt-6-luna', { inputTokens: 10_000, cachedInputTokens: 8_000, outputTokens: 0 }), 0.00028);
});

test('crossing the long-context threshold reprices the whole request', () => {
  near(costUsd('gpt-6-luna', { inputTokens: 272_000, outputTokens: 0 }), 0.0272);
  near(costUsd('gpt-6-luna', { inputTokens: 272_001, outputTokens: 0 }), 0.0544002);
});

test('an unknown model has no price, so it is an error and not zero', () => {
  assert.throws(() => costUsd('mystery', { inputTokens: 1, outputTokens: 1 }), /No pricing/);
});

// Fake counter: 10 tokens for the instructions, then one token per character.
const fake: CountTokens = async (_i, m) => 10 + m.reduce((n, x) => n + x.content.length, 0);
const msg = (content: string): ChatMessage => ({ role: 'user', content });

test('history that fits is left alone', async () => {
  assert.equal((await fitToBudget(fake, '', [msg('aaaa'), msg('bbbb')], 18)).dropped, 0);
});

test('the oldest messages are dropped first and the result fits', async () => {
  const r = await fitToBudget(fake, '', ['a', 'b', 'c', 'd', 'e'].map((x) => msg(x.repeat(10))), 35);
  assert.deepEqual([r.dropped, r.inputTokens, r.messages.at(-1)?.content[0]], [3, 30, 'e']);
});

test('a latest message that is too big fails clearly instead of being cut', async () => {
  await assert.rejects(fitToBudget(fake, '', [msg('a'), msg('x'.repeat(99))], 50), ContextBudgetError);
});
