import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyRules, triageTicket } from '../triage/triage.service.js';
import { MOCK_TRIAGE, type TicketTriage } from '../triage/triage.schema.js';
import { ClaudeProvider } from './claude.provider.js';
import { OpenAiProvider } from './openai.provider.js';
import { ProviderError } from './provider-error.js';

// Real SDKs, fake network. `stop` is each vendor's own way to say why the answer ended.
const fake = (body: unknown) => {
  const sent: any[] = [];
  const f = (async (_u: any, init: any) => { sent.push(JSON.parse(init.body)); return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }); }) as typeof fetch;
  return { f, sent };
};
const O = { fetch: undefined as unknown as typeof fetch, maxRetries: 0 };
const openai = (text: string, stop: 'ok' | 'cut' | 'refused' = 'ok') => {
  const n = fake({
    id: 'r', object: 'response', model: 'gpt-6-luna', status: stop === 'cut' ? 'incomplete' : 'completed',
    incomplete_details: stop === 'cut' ? { reason: 'max_output_tokens' } : null,
    output: [{ type: 'message', id: 'm', role: 'assistant', status: 'completed', content: [stop === 'refused' ? { type: 'refusal', refusal: text } : { type: 'output_text', text, annotations: [] }] }],
    usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 },
  });
  return { p: new OpenAiProvider('gpt-6-luna', 'test-key', { ...O, fetch: n.f }), sent: n.sent };
};
const claude = (text: string, stop: 'ok' | 'cut' | 'refused' = 'ok') => {
  const n = fake({
    id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_sequence: null,
    stop_reason: { ok: 'end_turn', cut: 'max_tokens', refused: 'refusal' }[stop], content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 5 },
  });
  return { p: new ClaudeProvider('claude-haiku-5-5', 'test-key', { ...O, fetch: n.f }), sent: n.sent };
};
const GOOD = JSON.stringify(MOCK_TRIAGE);
const badWith = (detail: string) => (e: ProviderError) => e.kind === 'bad_output' && e.detail === detail;

for (const [name, make] of [['openai', openai], ['claude', claude]] as const) {
  test(`${name}: a valid answer becomes typed data`, async () => {
    assert.equal((await triageTicket(make(GOOD).p, 'Charged twice!')).data.category, 'billing');
  });
  test(`${name}: broken JSON, wrong values and extra-long text are all rejected`, async () => {
    const change = (c: object) => JSON.stringify({ ...MOCK_TRIAGE, ...c });
    await assert.rejects(triageTicket(make('Sure! Here is the JSON').p, 'Hi'), badWith('not_json'));
    await assert.rejects(triageTicket(make(change({ priority: 'P1' })).p, 'Hi'), badWith('priority:invalid_value'));
    await assert.rejects(triageTicket(make(change({ summary: 'x'.repeat(201) })).p, 'Hi'), badWith('summary:too_big'));
  });
  test(`${name}: a cut-off or refused answer is never parsed`, async () => {
    await assert.rejects(triageTicket(make(GOOD.slice(0, 40), 'cut').p, 'Hi'), badWith('finish=length'));
    await assert.rejects(triageTicket(make('I can’t help with that.', 'refused').p, 'Hi'), badWith('finish=blocked'));
  });
}

test('the error detail names the field and the rule, never the value', async () => {
  const secret = 'card 4242';
  await assert.rejects(triageTicket(openai(JSON.stringify({ ...MOCK_TRIAGE, priority: secret })).p, 'Hi'),
    (e: ProviderError) => !`${e.message} ${e.detail}`.includes(secret));
});

test('one Zod schema, two vendor formats: only one of them is told the length limit as a rule', async () => {
  const o = openai(GOOD), c = claude(GOOD);
  await triageTicket(o.p, 'Hi'); await triageTicket(c.p, 'Hi');
  const os = o.sent[0].text.format, cs = c.sent[0].output_config.format.schema;
  assert.deepEqual([os.strict, os.schema.additionalProperties, cs.additionalProperties], [true, false, false]);
  assert.equal(os.schema.properties.summary.maxLength, 200);
  assert.equal(cs.properties.summary.maxLength, undefined); // the Claude SDK moves it into the description
  assert.match(cs.properties.summary.description, /maxLength: 200/);
});

test('business rules win over the model', () => {
  const t = (c: Partial<TicketTriage>): TicketTriage => ({ ...MOCK_TRIAGE, ...c });
  assert.equal(applyRules('refund', t({ refundRequested: true, needsHumanApproval: false })).needsHumanApproval, true);
  assert.equal(applyRules('no number here', t({ orderId: 'PD-1042' })).orderId, null);
  assert.equal(applyRules('order PD-1042', t({ orderId: 'PD-1042' })).orderId, 'PD-1042');
});
