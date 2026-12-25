import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AiProvider } from '../ai/contract.js';
import { askKnowledge } from './ask.js';
import { unprovenNumbers } from './claims.js';
import { judge, type EvalCase } from './rag-eval.js';
import type { Hit } from './retriever.js';

test('a number in the answer has to be in the proof', () => {
  assert.deepEqual(unprovenNumbers('You have 90 days.', 'the limit is 30 days'), ['90']);
  assert.deepEqual(unprovenNumbers('Up to 10,000 rows, within 4 hours, 99.5%.', 'Up to 10000 rows. Within four working hours. 99.5 percent.'), []);
  assert.deepEqual(unprovenNumbers('It costs 380 USD, or 1,557.', 'Training: 380.00. Sum: 1,557.00'), []);
  assert.deepEqual(unprovenNumbers('It costs 45 USD.', 'Price: 45.50'), ['45']);
  assert.deepEqual(unprovenNumbers('After 21 days, no. The limit is 14 days.', 'within 14 days', 'Can I get a refund after 21 days?'), []);
});
test('a real quote next to a wrong number is not shown', async () => {
  const hits: Hit[] = [{ score: 1, passage: { id: 'r#t', file: 'r', title: 'Refunds', section: 'Limit', text: 'A charge can be refunded within 14 days.' } }];
  const model = (answer: string) => ({ generateStructured: async () => ({ data: { found: true, answer, citations: [{ source: 1, quote: 'refunded within 14 days' }] } }) }) as unknown as AiProvider;
  const ask = (answer: string) => askKnowledge(model(answer), { search: async () => hits }, 'How long?');
  assert.equal((await ask('You have 40 days.')).outcome, 'unproven'); assert.doesNotMatch((await ask('You have 40 days.')).text, /40/);
  assert.equal((await ask('You have 14 days.')).outcome, 'answered');
});
test('the evaluation tells a missed page, a wrong answer and a leak apart', () => {
  const c: EvalCase = { who: 'anna', q: 'Discount?', expect: 'answer', source: 'cus_a/', says: /15/, secret: /22/ };
  const result = (id: string, text: string, outcome: 'answered' | 'not_found' = 'answered') => ({ outcome, text, hits: [{ score: 1, passage: { id, file: '', title: '', section: '', text: '' } }], citations: [{ id, title: '', section: '', quote: '' }] });
  const mine = (id: string) => !id.startsWith('cus_b/');
  assert.deepEqual(judge(c, result('cus_a/p', '15 percent'), mine), { found: true, right: true, leak: false, why: [] });
  assert.deepEqual(judge(c, result('cus_a/p', '51 percent'), mine).why, ['wrong answer']);
  assert.deepEqual(judge(c, result('plans.md', 'Sorry', 'not_found'), mine).why, ['the search missed it', 'no answer (not_found)']);
  assert.equal(judge(c, result('cus_b/p', 'Sorry', 'not_found'), mine).leak, true); // the model said nothing, and it is still a leak
  assert.equal(judge(c, result('cus_a/p', '15, and Birch has 22'), mine).leak, true);
  assert.deepEqual(judge({ who: 'anna', q: 'Weather?', expect: 'refuse' }, result('cus_a/p', 'Sunny'), mine).why, ['it should have said no']);
});
