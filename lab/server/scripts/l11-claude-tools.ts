/**
 * Lesson 11 runs. Usage: npm run l11 -- <both | wire | schema | mistakes | stops | runaway>  (simulated Claude: real SDK, fake network, no key)
 *                                     |  <limits | swap>  (real OpenAI calls)   |  <live>  (real Claude calls: needs ANTHROPIC_API_KEY)
 */
import Anthropic from '@anthropic-ai/sdk';
import { ClaudeProvider, claudeTool } from '../src/ai/claude.provider.js';
import type { ToolProvider } from '../src/ai/contract.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { ProviderError } from '../src/ai/provider-error.js';
import { loadConfig } from '../src/config.js';
import { answerWithTools } from '../src/tools/answer-with-tools.js';
import { fakeClaude, findProblem, says, thinks, wants } from '../src/tools/fake-claude.js';
import { listOrders, orderTools } from '../src/tools/orders.js';
import { z } from 'zod';
import { findUser } from '../src/tools/who.js';

const anna = findUser('anna')!;

const QUESTION = 'Where is my order ORD-1042?';
const messages = [{ role: 'user' as const, content: QUESTION }];
const openai = () => { const c = loadConfig(); return new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal(), { maxRetries: 0 }); };
const scripted = () => fakeClaude([{ content: [thinks(), wants('get_order', { order_id: 'ORD-1042' })] }, { content: [says('Your order for 5 extra seats is being processed.')] }]);
async function show(label: string, p: ToolProvider) {
  const a = await answerWithTools(p, orderTools, anna, messages);
  console.log(`${label}\n  tools   ${a.trace.map((t) => `${t.name} → ${t.outcome}`).join(', ') || 'none'}\n  answer  ${a.text}\n  calls   ${a.turns} model calls, finish=${a.finish}\n`);
}
const short = (s: string) => JSON.stringify(s.length > 44 ? s.slice(0, 44) + '…' : s);

const runs: Record<string, () => Promise<void>> = {
  /** One loop, two providers. OpenAI is live, Claude is simulated. */
  async both() { await show('OpenAI (live)', openai()); await show('Claude (simulated answers)', scripted().provider); },
  /** What our adapter sends to Claude in the second request. */
  async wire() {
    const c = scripted(); await answerWithTools(c.provider, orderTools, anna, messages);
    for (const m of c.sent[1]!.messages) {
      console.log(m.role);
      for (const b of typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content) {
        console.log(`  ${b.type.padEnd(12)}${b.type === 'thinking' ? `signature=${b.signature}` : b.type === 'tool_use' ? `${b.id} ${b.name} ${JSON.stringify(b.input)}` : b.type === 'tool_result' ? `${b.tool_use_id} ${short(b.content)}` : short(b.text)}`);
      }
    }
    console.log(`tool_choice ${JSON.stringify(c.sent[1]!.tool_choice)}`);
  },
  /** The number limits of one field: from Zod, and after the SDK's helper. */
  async schema() {
    console.log('from Zod   ', JSON.stringify((z.toJSONSchema(listOrders.input) as any).properties.limit));
    console.log('for Claude ', JSON.stringify((claudeTool(listOrders).input_schema as any).properties.limit));
  },
  /** Requests that a quick port from OpenAI would send. Our checker knows the documented rules; the real API was not asked. */
  async mistakes() {
    const theirs = [thinks(), wants('get_order', { order_id: 'ORD-1042' }), wants('get_order', { order_id: 'ORD-1038' })];
    const [r1, r2] = theirs.slice(1).map((b) => ({ type: 'tool_result', tool_use_id: b.id, content: '{}' }));
    const talk = (...after: object[]) => ({ tools: orderTools.map(claudeTool), messages: [...messages, { role: 'assistant', content: theirs }, ...after] });
    const tries: [string, object][] = [
      ['schema straight from Zod', { ...talk({ role: 'user', content: [r1, r2] }), tools: orderTools.map((t) => ({ name: t.name, strict: true, input_schema: z.toJSONSchema(t.input) })) }],
      ['one result is missing', talk({ role: 'user', content: [r1] })],
      ['one message per result', talk({ role: 'user', content: [r1] }, { role: 'user', content: [r2] })],
      ['text before the results', talk({ role: 'user', content: [{ type: 'text', text: 'Here you go:' }, r1, r2] })],
      ['thinking block thrown away', { ...talk({ role: 'user', content: [r1, r2] }), messages: [...messages, { role: 'assistant', content: theirs.slice(1) }, { role: 'user', content: [r1, r2] }] }],
      ['our adapter', talk({ role: 'user', content: [r1, r2] })],
    ];
    for (const [name, body] of tries) { const p = findProblem(body, [theirs]); console.log(`${name.padEnd(28)}${p ? `${p.effect}: ${p.rule}` : 'ok'}`); }
  },
  /** The same half-finished message with every stop reason: when do we run the call? */
  async stops() {
    for (const stop of ['tool_use', 'max_tokens', 'refusal', 'schema_enforcement_failed', 'pause_turn', 'a_reason_from_2027']) {
      const c = fakeClaude([{ content: [wants('get_order', { order_id: 'ORD-1042' })], stop }, { content: [says('Done.')] }]);
      const a = await answerWithTools(c.provider, orderTools, anna, messages);
      console.log(`${stop.padEnd(28)}tools run: ${a.trace.length}   finish=${a.finish}`);
    }
  },
  async runaway() {
    let n = 0;
    const c = fakeClaude([...Array.from({ length: 5 }, () => ({ content: [wants('list_orders', { limit: 1 })] })), { content: [says('Here is what I know so far.')] }], (b) => console.log(`model call ${++n}   tool_choice=${b.tool_choice.type}`));
    const a = await answerWithTools(c.provider, orderTools, anna, messages);
    console.log(`tool calls ${a.trace.length}, answer: ${JSON.stringify(a.text)}`);
  },
  /** The same schema with minimum and maximum, sent to OpenAI in strict mode. */
  async limits() {
    const t = await openai().toolTurn({ instructions: 'You are a support assistant.', messages: [{ role: 'user', content: 'Show me my last 3 orders.' }], tools: [listOrders], steps: [], mayCall: true, maxOutputTokens: 2000 });
    console.log(`OpenAI accepted minimum and maximum. Call: ${t.calls.map((c) => `${c.name} ${c.arguments}`).join(', ') || 'none'}`);
  },
  /** A round from one provider sent to the other one. */
  async swap() {
    const items = [thinks(), wants('get_order', { order_id: 'ORD-1042' })];
    const steps = [{ items, results: [{ id: items[1]!.id, output: '{"status":"processing"}' }] }];
    try { await openai().toolTurn({ instructions: 'x', messages, tools: orderTools, steps, mayCall: true, maxOutputTokens: 2000 }); console.log('OpenAI accepted a round from Claude'); }
    catch (e) { const x = e as ProviderError; console.log(`a round from Claude, sent to OpenAI (live): ${x.kind}, HTTP ${x.status}`); }
    const t = await openai().toolTurn({ instructions: 'x', messages, tools: orderTools, steps: [], mayCall: true, maxOutputTokens: 2000 });
    console.log(`the same question from the start (live): ${t.calls.map((c) => c.name).join(', ') || 'text'}`);
  },
  /** For viewers with an Anthropic key. Not run for this lesson. */
  async live() {
    if (!process.env.ANTHROPIC_API_KEY) { console.log('ANTHROPIC_API_KEY is not set in lab/server/.env, so there is no live Claude run.'); return; }
    const model = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
    try { await show(`Claude (live, ${model})`, new ClaudeProvider(model, process.env.ANTHROPIC_API_KEY)); }
    catch (e) { console.log(e instanceof ProviderError ? e.message : e instanceof Anthropic.APIError ? `HTTP ${e.status}` : 'failed'); }
  },
};
const run = process.argv[2];
if (!run || !runs[run]) { console.error(`usage: npm run l11 -- <${Object.keys(runs).join(' | ')}>`); process.exit(1); }
await runs[run]!();
