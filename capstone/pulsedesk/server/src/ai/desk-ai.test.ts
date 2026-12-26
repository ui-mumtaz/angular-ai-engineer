import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { runAgent } from '../agent/run-agent.js';
import { ScriptedModel } from '../testing/parts.js';
import { Once } from '../tools/once.js';
import { defineTool } from '../tools/tool.js';
import type { UsageLedger } from '../usage/ledger.js';
import { DeskAi } from './desk-ai.js';
import { ProviderError } from './provider-error.js';

const who = { userId: 'anna', customerId: 'cus_a', can: new Set(['help:read' as const]) }, down = () => new ProviderError('unavailable', 'openai', 503);
/** A ledger without a database: it only remembers what it was told. */
function book() {
  const rows: { provider: string; feature: string; customer: string; error?: string }[] = [];
  const ledger = { reserve: async (c: any, provider: string) => { rows.push({ provider, feature: c.feature, customer: c.customerId }); return String(rows.length - 1); }, settle: async (id: string, _m: string, r: any) => { rows[Number(id)]!.error = r.error; } } as unknown as UsageLedger;
  return { rows, ledger };
}
const look = defineTool({ name: 'look', description: 'x', needs: 'help:read', input: z.object({}), run: async () => ({ mail: 'anna@alder.example', ok: true }) });
const run = (ai: DeskAi) => runAgent(ai.for(who, 'assistant'), { instructions: 'x', tools: [look] }, who, 'My card is 4111 1111 1111 1111. Why?', { once: new Once(), audit: () => {}, retry: { tries: 1 } });

test('one question goes through all layers: no private numbers go out, and every round has a bill', async () => {
  const m = new ScriptedModel('openai', [[{ name: 'look', args: {} }], 'Done.']), b = book();
  const s = await run(new DeskAi([m], b.ledger));
  assert.equal(s.stop, 'answered');
  assert.match(m.asked[0]!.messages[0]!.content, /\[card\]/); assert.match(m.asked[1]!.steps[0]!.results[0]!.output, /\[email\]/);
  assert.deepEqual(b.rows.map((r) => [r.provider, r.feature, r.customer]), [['openai', 'assistant', 'cus_a'], ['openai', 'assistant', 'cus_a']]);
});
test('the first provider is down: the second one answers, does the whole run, and gets its own bill', async () => {
  const first = new ScriptedModel('openai', [down()]), second = new ScriptedModel('claude', [[{ name: 'look', args: {} }], 'Done.']), b = book();
  const s = await run(new DeskAi([first, second], b.ledger));
  assert.equal(s.stop, 'answered'); assert.equal(s.steps[0]!.provider, 'claude');
  assert.equal(first.asked.length, 1); // it's back in the second round, and still nobody asks it: it can't read the steps of the other one
  assert.deepEqual(b.rows.map((r) => [r.provider, r.error]), [['openai', 'unavailable'], ['claude', undefined], ['claude', undefined]]);
});
test('the provider breaks in the middle: the run ends, and the other one never gets steps that it can not read', async () => {
  const first = new ScriptedModel('openai', [[{ name: 'look', args: {} }], down()]), second = new ScriptedModel('claude');
  const s = await run(new DeskAi([first, second], book().ledger));
  assert.equal(s.stop, 'failed'); assert.equal(second.asked.length, 0);
});
test('the fuse is shared by all customers, and a call that was never sent has no price', async () => {
  const first = new ScriptedModel('openai', [down(), down(), down()]), second = new ScriptedModel('claude'), b = book(), ai = new DeskAi([first, second], b.ledger);
  for (let i = 0; i < 3; i++) await run(ai);
  await ai.for({ customerId: 'cus_b' }, 'triage').toolTurn({ instructions: 'x', messages: [], tools: [], steps: [], mayCall: false, maxOutputTokens: 10 });
  assert.equal(first.asked.length, 3); assert.equal(b.rows.findLast((r) => r.provider === 'openai')!.error, 'breaker_open');
});
test('a budget that is used up is no reason to try the other provider', async () => {
  const { ledger } = book(), second = new ScriptedModel('claude'); ledger.reserve = async (_c, p) => { throw new ProviderError('budget', p); };
  const s = await run(new DeskAi([new ScriptedModel(), second], ledger));
  assert.deepEqual([s.stop, s.error, second.asked.length], ['failed', 'budget', 0]);
});
