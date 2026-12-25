/** Lesson 19 runs. Usage: npm run l19 -- <investigate | blind | plan | simple>  (real OpenAI calls)   |   <map | runaway>  (no model or a fake one, no key). */
import type { ToolStep } from '../src/ai/contract.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { costUsd } from '../src/ai/pricing.js';
import { loadConfig } from '../src/config.js';
import { exportAgent, getStorage } from '../src/agent/exports.js';
import { runAgent, type AgentSpec } from '../src/agent/run-agent.js';
import { startState, transition, type AgentEvent, type AgentState } from '../src/agent/state.js';
import { fakeClaude, says, wants } from '../src/tools/fake-claude.js';
import { getOrder, orderTools } from '../src/tools/orders.js';
import { defineTool } from '../src/tools/tool.js';
import { findUser } from '../src/tools/who.js';

const anna = findUser('anna')!, audit = () => {};
const openai = () => { const c = loadConfig(); return new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal()); };
const short = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n)}…` : s);
const price = (s: { usage: AgentState['usage'] }) => `$${costUsd('gpt-6-luna', s.usage).toFixed(5)}`;

/** One line for each thing that happens. */
function print(e: AgentEvent) {
  if (e.type === 'planned') e.plan.forEach((p, i) => console.log(`  plan ${i + 1}   ${p}`));
  if (e.type === 'asked') for (const c of e.calls) console.log(`  act      ${c.name} ${c.arguments}`);
  if (e.type === 'observed') for (const r of e.results) console.log(`  observe  ${short(r.output)}`);
  if (e.type === 'ended') console.log(`  end      ${e.stop}\n  answer   ${e.text}`);
}
async function show(goal: string, spec: AgentSpec = exportAgent) {
  const p = openai(), t = performance.now();
  console.log(`goal: ${goal}`);
  const s = await runAgent(p, spec, anna, goal, { audit, onEvent: print });
  console.log(`  cost     ${s.turns} model calls, ${s.usage.inputTokens} in, ${s.usage.outputTokens} out, ${price(s)}, ${((performance.now() - t) / 1000).toFixed(1)} s\n`);
}

const runs: Record<string, () => Promise<void>> = {
  /** The same kind of question, and two different ways through the tools. */
  async investigate() { await show('My export of the project Atlas failed. What can I do?'); await show('My export of the project Borealis failed. What can I do?'); },
  /** The tool that would show the cause is missing. */
  async blind() { await show('My export of the project Atlas failed. How much storage do I have to free up?', { ...exportAgent, tools: exportAgent.tools.filter((t) => t !== getStorage) }); },
  /** Atlas needs 4 GB and has 2.5 GB, so 1.5 GB is the right answer. Which change helps: a plan, or a better tool? Ten runs each, five at a time. */
  async plan() {
    const goal = 'My export of the project Atlas failed. What can I do?';
    const old = defineTool({ ...getStorage, async run(input, ctx) { const { free_gb: _, ...s } = await getStorage.run(input, ctx) as Record<string, unknown>; return s; } });
    const without = exportAgent.tools.map((t) => (t === getStorage ? old : t));
    await show(goal, { ...exportAgent, tools: without, plan: true });
    for (const [name, spec] of [['no plan', { tools: without }], ['with a plan', { tools: without, plan: true }], ['no plan, better tool', {}]] as [string, Partial<AgentSpec>][]) {
      const all: { s: AgentState; ms: number }[] = [];
      for (let i = 0; i < 2; i++) all.push(...await Promise.all(Array.from({ length: 5 }, async () => { const t = performance.now(); return { s: await runAgent(openai(), { ...exportAgent, ...spec }, anna, goal, { audit }), ms: performance.now() - t }; })));
      const mean = (f: (x: (typeof all)[number]) => number) => all.reduce((n, x) => n + f(x), 0) / all.length;
      const right = all.filter((x) => /1\.5/.test(x.s.text)), four = all.filter((x) => !right.includes(x) && /\b4(\.0)? ?GB/.test(x.s.text));
      console.log(`${name.padEnd(21)} "1.5 GB": ${String(right.length).padStart(2)}/10   only "4 GB": ${four.length}/10   ${mean((x) => x.s.turns).toFixed(1)} model calls, ${mean((x) => x.s.usage.inputTokens).toFixed(0)} in, ${mean((x) => x.s.usage.outputTokens).toFixed(0)} out, ${(mean((x) => x.ms) / 1000).toFixed(1)} s`);
      const other = four[0] ?? all.find((x) => !right.includes(x)); if (other) console.log(`    for example: ${other.s.text}`);
    }
  },
  /** A question that needs no agent: our code already knows the way. Five times each, one after the other. */
  async simple() {
    const question = 'Where is my order ORD-1042?', p = openai();
    const fixed = async () => { // read the number, load the order, one model call for the words
      const order_id = question.match(/ORD-\d{4}/)![0];
      const order = await getOrder.run({ order_id }, { who: anna, requestId: 'x', signal: new AbortController().signal } as Parameters<typeof getOrder.run>[1]);
      const r = await p.generateText({ instructions: 'You are a support assistant. Answer in one or two sentences, only from the order.', input: `${question}\n\nOrder: ${JSON.stringify(order)}`, maxOutputTokens: 1000 });
      return { turns: 1, usage: r.usage!, text: r.text };
    };
    const agent = () => runAgent(p, { instructions: 'You are a support assistant. Answer in one or two sentences. Facts come only from the tools.', tools: orderTools }, anna, question, { audit });
    for (const [name, work] of [['fixed steps', fixed], ['agent', agent]] as const) {
      let ms = 0, turns = 0; const usage = { inputTokens: 0, outputTokens: 0 }; let text = '';
      for (let i = 0; i < 5; i++) { const t = performance.now(), r = await work(); ms += performance.now() - t; turns += r.turns; usage.inputTokens += r.usage.inputTokens; usage.outputTokens += r.usage.outputTokens; text = r.text; }
      console.log(`${name.padEnd(12)} ${turns / 5} model calls, ${Math.round(usage.inputTokens / 5)} in, ${Math.round(usage.outputTokens / 5)} out, ${(ms / 5000).toFixed(1)} s   ${text}`);
    }
  },
  /** The state machine alone: events in, state out. */
  async map() {
    const say = (s: AgentState) => console.log(`${s.phase.padEnd(9)} turns ${s.turns}   rounds ${s.steps.length}   pending ${s.pending?.calls.length ?? 0}   stop ${s.stop ?? '-'}`);
    const usage = { inputTokens: 100, outputTokens: 20 }, call = { id: 'c1', name: 'list_exports', arguments: '{}' };
    let s = startState('Why did my export fail?'); say(s);
    for (const e of [{ type: 'asked', calls: [call], items: [], usage }, { type: 'observed', results: [{ id: 'c1', output: '{}' }], trace: [{ name: call.name, outcome: 'ok', ms: 3 }] }, { type: 'ended', stop: 'answered', text: 'Because …', usage }] as AgentEvent[]) { s = transition(s, e); console.log(`  ${e.type}`); say(s); }
    try { transition(s, { type: 'asked', calls: [], items: [] satisfies ToolStep['items'] }); } catch (err) { console.log(`one more call after the end → ${(err as Error).message}`); }
  },
  /** A fake model that only ever asks for tools. */
  async runaway() {
    const c = fakeClaude([...Array.from({ length: 5 }, (_, i) => ({ content: [wants(i % 2 ? 'get_storage' : 'list_exports', {})] })), { content: [says('I checked your exports, but I did not find the cause.')] }]);
    const s = await runAgent(c.provider, exportAgent, anna, 'Why did my export fail?', { audit, onEvent: (e, st) => console.log(`${e.type.padEnd(9)} → ${st.phase.padEnd(9)} turn ${st.turns}`) });
    console.log(`stop: ${s.stop}\nanswer: ${s.text}`);
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
