import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { z } from 'zod';
import type { ToolProvider, ToolTurn } from '../ai/contract.js';
import { answerWithTools } from './answer-with-tools.js';
import type { AuditEvent } from './audit.js';
import { Once } from './once.js';
import { orderTools } from './orders.js';
import { createSeats } from './seats.js';
import { defineTool, runTool, toolsFor, type ToolContext } from './tool.js';
import { findUser } from './who.js';

const alive = setInterval(() => {}, 1000); after(() => clearInterval(alive)); // some tools below never end
const anna = findUser('anna')!, ben = findUser('ben')!, cara = findUser('cara')!;
const call = (args: unknown = { seats: 2 }, name = 'add_seats', id = 'c1') => ({ id, name, arguments: JSON.stringify(args) });

function setup() {
  const seats = createSeats(), events: AuditEvent[] = [];
  const ctx: ToolContext = { who: anna, requestId: 'r1', signal: new AbortController().signal, once: new Once(), audit: (e) => events.push(e) };
  return { seats, tools: [...orderTools, seats.addSeats], ctx, events };
}
/** A model that asks for the calls we tell it to, then answers. It also remembers which tools it was told about. */
function scripted(...calls: ToolTurn['calls'][]) {
  const offered: string[][] = [], results: string[] = []; let n = 0;
  const provider = { name: 'openai', model: 'scripted', async toolTurn(req: Parameters<ToolProvider['toolTurn']>[0]) {
    offered.push(req.tools.map((t) => t.name)); results.push(...(req.steps.at(-1)?.results.map((r) => r.output) ?? []));
    const now = req.mayCall ? calls[n++] ?? [] : [];
    return { text: now.length ? '' : 'done', finish: 'complete', calls: now, items: [] } as unknown as ToolTurn;
  } } as unknown as ToolProvider;
  return { provider, offered, results };
}

test('the model only hears about tools that this user may use', () => {
  const { tools } = setup();
  assert.deepEqual(toolsFor(anna, tools).map((t) => t.name), ['get_order', 'list_orders', 'add_seats']);
  assert.deepEqual(toolsFor(ben, tools).map((t) => t.name), ['get_order', 'list_orders']);
});

test('a hidden tool is still refused when the model asks for it anyway', async () => {
  const { seats, tools, ctx, events } = setup();
  const m = scripted([call()]);
  await answerWithTools(m.provider, tools, ben, [{ role: 'user', content: 'x' }], ctx);
  assert.deepEqual(m.offered[0], ['get_order', 'list_orders']);
  assert.deepEqual(m.results, ['{"error":"forbidden"}']);
  assert.equal(seats.count('cus_a'), 20);
  assert.equal(events[0]!.outcome, 'forbidden');
});

test('the customer comes from the session: an id in the arguments changes nothing', async () => {
  const { seats, tools, ctx } = setup();
  await runTool(tools, call({ seats: 2, customer_id: 'cus_b' }), ctx);
  assert.equal(seats.count('cus_a'), 22);
  assert.equal(seats.count('cus_b'), 5);
});

test('an unknown user id finds nobody, also not a built-in name', () => {
  for (const id of ['nobody', '', 'constructor', '__proto__']) assert.equal(findUser(id), undefined);
});

test('the schema limits the damage: zero, negative, half, too many and text never reach the tool', async () => {
  const { seats, tools, ctx } = setup();
  for (const n of [0, -3, 1.5, 6, 500, '2']) assert.equal((await runTool(tools, call({ seats: n }), ctx)).outcome, 'invalid_arguments');
  assert.equal(seats.count('cus_a'), 20);
});

test('a business rule is an answer, not a failure', async () => {
  const { tools, ctx } = setup();
  const outputs = [];
  for (const requestId of ['r1', 'r2', 'r3']) outputs.push(await runTool(tools, call({ seats: 5 }), { ...ctx, requestId }));
  assert.equal(outputs[2]!.outcome, 'ok');
  assert.equal(outputs[2]!.result.failed, undefined);
  assert.match(outputs[2]!.result.output, /plan_limit/);
});

test('a retry with the same request id gets the first result, although the call has a new id', async () => {
  const { seats, tools, ctx, events } = setup();
  const a = await runTool(tools, call({ seats: 2 }, 'add_seats', 'call_1'), ctx), b = await runTool(tools, call({ seats: 2 }, 'add_seats', 'call_2'), ctx);
  assert.equal(seats.count('cus_a'), 22);
  assert.equal(a.result.output, b.result.output);
  assert.equal(b.result.id, 'call_2');
  assert.deepEqual(events.map((e) => e.repeated), [undefined, true]);
});

test('two requests at the same moment run it once', async () => {
  let runs = 0; const { ctx } = setup();
  const slow = defineTool({ name: 'slow', description: 'x', needs: 'seats:add', changes: true, input: z.object({}), async run() { runs++; await sleep(30); return { order_id: 'ORD-1' }; } });
  const both = await Promise.all([runTool([slow], call({}, 'slow'), ctx), runTool([slow], call({}, 'slow'), ctx)]);
  assert.equal(runs, 1);
  assert.equal(both[0]!.result.output, both[1]!.result.output);
});

test('a new question may do the same thing again, and another user never gets my result', async () => {
  const { seats, tools, ctx } = setup();
  await runTool(tools, call(), ctx);
  await runTool(tools, call(), { ...ctx, requestId: 'r2' });
  await runTool(tools, call(), { ...ctx, who: cara });
  assert.equal(seats.count('cus_a'), 24);
  assert.equal(seats.count('cus_b'), 7);
});

test('the model chooses another number on the retry: conflict, and nothing runs', async () => {
  const { seats, tools, ctx } = setup();
  await runTool(tools, call({ seats: 2 }), ctx);
  const r = await runTool(tools, call({ seats: 3 }), ctx);
  assert.equal(r.outcome, 'conflict');
  assert.equal(seats.count('cus_a'), 22);
});

test('a change that ends without an answer is "unknown", and it is not tried again', async () => {
  for (const mode of ['hangs', 'throws'] as const) {
    let runs = 0; const { ctx } = setup();
    const t = defineTool({ name: 't', description: 'x', needs: 'seats:add', changes: true, input: z.object({}), async run() { runs++; if (mode === 'throws') throw new Error('connection lost'); await new Promise(() => {}); } });
    const first = await runTool([t], call({}, 't'), ctx, 20), again = await runTool([t], call({}, 't'), ctx, 20);
    assert.equal(first.outcome, 'unknown_result');
    assert.equal(again.outcome, 'unknown_result');
    assert.match(first.result.output, /Do not call this tool again/);
    assert.equal(runs, 1);
  }
});

test('the customer leaves: the change is finished, and the retry gets its result', async () => {
  const { ctx } = setup(); const left = new AbortController(); let finished = false;
  const t = defineTool({ name: 't', description: 'x', needs: 'seats:add', changes: true, input: z.object({}), async run(_, { signal }) { await sleep(40, undefined, { signal }); finished = true; return { order_id: 'ORD-7' }; } });
  const first = runTool([t], call({}, 't'), { ...ctx, signal: left.signal });
  left.abort();
  await assert.rejects(first);
  const again = await runTool([t], call({}, 't'), ctx);
  assert.ok(finished);
  assert.equal(again.result.output, '{"order_id":"ORD-7"}');
});

test('the audit has one event for every attempt, and no arguments or results in it', async () => {
  const { tools, ctx, events } = setup();
  await runTool(tools, call(), ctx);
  await runTool(tools, call({ seats: 500 }), ctx);
  await runTool(tools, call({ note: 'my card is 4242' }, 'delete_everything'), ctx);
  await runTool(tools, call(), { ...ctx, who: ben });
  assert.deepEqual(events.map((e) => [e.userId, e.tool, e.outcome, e.ref]), [
    ['anna', 'add_seats', 'ok', 'ORD-1043'], ['anna', 'add_seats', 'invalid_arguments', undefined],
    ['anna', '(unknown)', 'unknown_tool', undefined], ['ben', 'add_seats', 'forbidden', undefined],
  ]);
  assert.doesNotMatch(JSON.stringify(events), /4242|delete_everything|500|seats_now/);
});
