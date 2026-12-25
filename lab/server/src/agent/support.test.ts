import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { ingest } from '../rag/ingest.js';
import { WordIndex } from '../rag/retriever.js';
import type { AuditEvent } from '../tools/audit.js';
import { fakeClaude, says, wants, type Round } from '../tools/fake-claude.js';
import { Once } from '../tools/once.js';
import { findUser } from '../tools/who.js';
import { askSupport, MemoryDesk, type SupportDeps } from './support-agent.js';
import type { RunOptions } from './run-agent.js';

const pages = new WordIndex(await ingest());
const alive = setInterval(() => {}, 1_000);
after(() => clearInterval(alive));
const refund = (order_id: string, more = {}) => wants('request_refund', { order_id, reason: 'bought by mistake', ...more });
async function ask(rounds: Round[], user = 'anna', o: RunOptions & { deps?: Partial<SupportDeps>; limits?: object } = {}) {
  const c = fakeClaude(rounds), desk = new MemoryDesk(), audit: AuditEvent[] = [];
  const deps = { search: (q: string, n: number) => pages.search(q, n), desk, today: '2026-12-25', ...o.deps };
  const a = await askSupport(c.provider, deps, findUser(user)!, 'Please help me', { once: new Once(), audit: (e) => audit.push(e), ...o });
  const result = (round: number) => JSON.parse(c.sent[round]!.messages.at(-1).content[0].content);
  return { a, desk, audit, sent: c.sent, result };
}

test('support · a question is answered from the help pages, and no request is made', async () => {
  const { a, desk, result } = await ask([{ content: [wants('search_help', { question: 'How long can I get a refund?' })] }, { content: [says('14 days.')] }]);
  assert.equal(a.state.stop, 'answered'); assert.equal(a.status, undefined); assert.equal(desk.requests.length, 0);
  assert.ok(result(1).passages.some((p: any) => p.page === 'Refunds')); assert.ok(result(1).passages.length <= 3);
});
test('support · a refund is only requested: the person gets facts from our server, and the status is our own sentence', async () => {
  const { a, desk, result, audit } = await ask([{ content: [refund('ORD-1042')] }, { content: [says('Great news, your refund is approved!')] }]);
  assert.equal(a.state.stop, 'handed_over'); assert.equal(result(1).status, 'waiting_for_a_person');
  assert.match(a.status!, /REQ-1 .* Nothing is decided/); // whatever the model writes, this line stays true
  assert.deepEqual(desk.requests, [{ id: 'REQ-1', kind: 'refund', customerId: 'cus_a', userId: 'anna', summary: 'bought by mistake', facts: { id: 'ORD-1042', item: '5 extra seats', status: 'processing', total: '60.00 USD', date: '2026-12-22', days_ago: 3, limit_days: 14 } }]);
  assert.deepEqual([audit[0]!.changes, audit[0]!.ref], [true, 'REQ-1']);
});
test('support · too late, already refunded, or not your order: code decides, and nobody gets a request', async () => {
  for (const [user, id, error] of [['anna', 'ORD-1038', 'outside_time_limit'], ['cara', 'ORD-1040', 'already_refunded'], ['anna', 'ORD-1040', 'order_not_found']] as const) {
    const r = await ask([{ content: [refund(id)] }, { content: [says('Sorry.')] }], user);
    assert.equal(r.result(1).error, error); assert.equal(r.desk.requests.length, 0); assert.equal(r.a.state.stop, 'answered');
  }
});
test('support · the limit of 14 days: day 14 is fine, day 15 is not', async () => {
  for (const [today, n] of [['2027-01-05', 1], ['2027-01-06', 0]] as const) assert.equal((await ask([{ content: [refund('ORD-1042')] }, { content: [says('Ok.')] }], 'anna', { deps: { today } })).desk.requests.length, n);
});
test('support · Ben may not ask for refunds: the tool is not offered, and an invented call is forbidden', async () => {
  const { sent, desk, a } = await ask([{ content: [refund('ORD-1042')] }, { content: [says('Sorry.')] }], 'ben');
  assert.ok(!sent[0]!.tools.some((t: any) => t.name === 'request_refund')); assert.equal(a.state.trace[0]!.outcome, 'forbidden'); assert.equal(desk.requests.length, 0);
});
test('support · Ben asks a person for a refund: the person sees that he may not ask for one', async () => {
  const { desk } = await ask([{ content: [wants('hand_over', { summary: 'The owner Ben wants a refund for ORD-1042.' })] }, { content: [says('Sent.')] }], 'ben');
  assert.deepEqual(desk.requests[0]!.facts, { may_ask_for_refunds: false }); assert.equal(desk.requests[0]!.kind, 'question');
});
test('support · asked twice in one run: one request',async () => {
  const { desk, a } = await ask([{ content: [refund('ORD-1042'), refund('ORD-1042')] }, { content: [refund('ORD-1042', { reason: 'other words' })] }, { content: [says('Sent.')] }]);
  assert.equal(desk.requests.length, 1); assert.deepEqual(a.state.trace.map((t) => t.outcome), ['ok', 'ok', 'conflict']);
});
test('support · a run that gets nowhere is handed over by our code, not by the model', async () => {
  const { a, desk } = await ask([{ content: [wants('list_orders', { limit: 1 })] }], 'anna', { limits: { turns: 3 } });
  assert.equal(a.state.stop, 'turn_limit'); assert.match(a.status!, /REQ-1/);
  assert.deepEqual(desk.requests[0]!.facts, { stopped: 'turn_limit', tools: ['list_orders: ok', 'list_orders: ok'] }); assert.equal(desk.requests[0]!.summary, 'Please help me');
});
test('support · time runs out in the middle of a request: the person hears that it may be done', async () => {
  let open = 0;
  const slow = { requests: [] as any[], async add(r: any) { if (!open++) return new Promise<string>(() => {}); this.requests.push(r); return 'REQ-9'; } };
  const { a } = await ask([{ content: [refund('ORD-1042')] }], 'anna', { deps: { desk: slow }, limits: { ms: 100 } });
  assert.equal(a.state.stop, 'time_limit'); assert.equal(slow.requests[0].facts.maybe_done, 'request_refund');
});
test('support · nobody knows if the request arrived: the text of the model is not shown, and a person checks it', async () => {
  let n = 0;
  const lost = { requests: [] as any[], async add(r: any) { if (!n++) return new Promise<string>(() => {}); this.requests.push(r); return 'REQ-9'; } };
  const { a } = await ask([{ content: [refund('ORD-1042')] }, { content: [says("I've sent your refund request.")] }], 'anna', { deps: { desk: lost }, limits: { toolMs: 50 } });
  assert.equal(a.state.stop, 'answered'); assert.match(a.text, /not sure/); assert.equal(lost.requests[0].facts.maybe_done, 'request_refund'); assert.match(a.status!, /REQ-9/);
});
test('support · the customer left: no request appears out of nowhere', async () => {
  const { a, desk } = await ask([{ content: [says('x')] }], 'anna', { signal: AbortSignal.abort() });
  assert.equal(a.state.stop, 'canceled'); assert.equal(desk.requests.length, 0);
});
