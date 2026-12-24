/** Lesson 10 runs. Usage: npm run l10 -- <without | with | raw | two | wrong | forgot | cost | describe>  (real OpenAI calls)   |   <runaway>  (fake network, no key). */
import OpenAI from 'openai';
import { zodResponsesFunction } from 'openai/helpers/zod';
import { z } from 'zod';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { loadConfig } from '../src/config.js';
import { answerWithTools } from '../src/tools/answer-with-tools.js';
import { getOrder, listOrders, orderTools } from '../src/tools/orders.js';
import { defineTool, type Tool } from '../src/tools/tool.js';
import { findUser } from '../src/tools/who.js';

const anna = findUser('anna')!;

const live = () => { const c = loadConfig(); return { p: new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal()), client: new OpenAI({ apiKey: c.OPENAI_API_KEY!.reveal() }), model: c.OPENAI_MODEL }; };
const forModel = (t: Tool) => zodResponsesFunction({ name: t.name, description: t.description, parameters: t.input });
async function ask(question: string, tools: readonly Tool[] = orderTools) {
  const a = await answerWithTools(live().p, tools, anna, [{ role: 'user', content: question }]);
  console.log(`question  ${question}`);
  console.log(`tools     ${a.trace.map((t) => `${t.name} → ${t.outcome}`).join(', ') || 'none'}`);
  console.log(`answer    ${a.text}`);
  console.log(`cost      ${a.turns} model call${a.turns > 1 ? 's' : ''}, ${a.usage.inputTokens} input tokens, ${a.usage.outputTokens} output tokens\n`);
}

const runs: Record<string, () => Promise<void>> = {
  without: () => ask('Where is my order ORD-1042?', []),
  with: () => ask('Where is my order ORD-1042?'),
  two: async () => { await ask('Which one was more expensive, ORD-1042 or ORD-1038?'); await ask('What did I buy last?'); await ask('How are you today?'); },
  wrong: async () => { await ask('Where is order ORD-1040?'); await ask('Where is order 1042?'); },
  /** What really travels, item by item. */
  async raw() {
    const { p } = live(); const messages = [{ role: 'user' as const, content: 'Where is my order ORD-1042?' }];
    const turn = await p.toolTurn({ instructions: 'You are a support assistant.', messages, tools: orderTools, steps: [], mayCall: true, maxOutputTokens: 2000 });
    for (const i of turn.items as any[]) console.log(i.type === 'function_call' ? JSON.stringify({ type: i.type, call_id: i.call_id.slice(0, 12) + '…', name: i.name, arguments: i.arguments }) : `{ type: ${i.type} }`);
    console.log(`text: ${JSON.stringify(turn.text)}`);
  },
  /** A call without a result, and a result without its call. */
  async forgot() {
    const { client, model } = live(); const tools = orderTools.map(forModel); const question = { role: 'user' as const, content: 'Where is my order ORD-1042?' };
    const base = { model, tools, store: false, include: ['reasoning.encrypted_content' as const], max_output_tokens: 2000 };
    const r = await client.responses.create({ ...base, input: [question] });
    const call = r.output.find((o) => o.type === 'function_call'); if (!call) return console.log('the model did not call a tool this time');
    const out = { type: 'function_call_output' as const, call_id: call.call_id, output: '{"status":"processing"}' };
    for (const [name, input] of [['call, but no result', [question, ...r.output]], ['result, but no call', [question, out]]] as const) {
      try { await client.responses.create({ ...base, input: [...input] as OpenAI.Responses.ResponseInputItem[] }); console.log(`${name}: accepted`); }
      catch (e) { const x = e as { status?: number; message?: string }; console.log(`${name}: HTTP ${x.status}  ${String(x.message).replace(/call_\w+/g, 'call_…')}`); }
    }
  },
  /** Tool definitions are input tokens in every request. The count endpoint needs a key, but no answer is generated. */
  async cost() {
    const { client, model } = live();
    const many = Array.from({ length: 20 }, (_, i) => defineTool({ ...getOrder, name: `get_order_${i + 1}` }));
    for (const [name, tools] of [['no tools', []], ['2 tools', orderTools], ['20 tools', many]] as const) {
      const n = await client.responses.inputTokens.count({ model, input: 'Where is my order ORD-1042?', tools: tools.map(forModel) });
      console.log(`${name.padEnd(10)} ${String(n.input_tokens).padStart(5)} input tokens`);
    }
  },
  /** The same two tools with lazy and with clear descriptions. Only the first choice counts. Three rounds for each question. */
  async describe() {
    const { p } = live();
    const lazy = [defineTool({ ...getOrder, name: 'order_info', description: 'Order info', input: z.object({ id: z.string() }) }), defineTool({ ...listOrders, name: 'order_data', description: 'Order data', input: z.object({ n: z.number() }) })];
    const questions: [string, 'one' | 'list' | 'none'][] = [
      ['Where is ORD-1042?', 'one'], ['What did I buy last?', 'list'], ['Is my seat order done?', 'list'], ['Status of order 1038 please', 'one'],
      ['Do I have any refunded orders?', 'list'], ['How do I change my password?', 'none'], ['How much was ORD-1038?', 'one'], ['Thanks, bye!', 'none'],
    ];
    for (const [name, tools] of [['lazy', lazy], ['clear', orderTools]] as const) {
      let ok = 0, format = 0, one = 0; const wrong = new Map<string, number>();
      const results = await Promise.all(questions.flatMap(([q, want]) => [1, 2, 3].map(async () => ({ q, want, t: await p.toolTurn({ instructions: 'You are a support assistant for a SaaS product. The customer is signed in.', messages: [{ role: 'user', content: q }], tools, steps: [], mayCall: true, maxOutputTokens: 2000 }) }))));
      for (const { q, want, t } of results) {
        const first = t.calls[0]; const got = !first ? 'none' : first.name === tools[0]!.name ? 'one' : 'list';
        if (got === want) ok++; else wrong.set(`${q} → ${got}`, (wrong.get(`${q} → ${got}`) ?? 0) + 1);
        if (got === 'one') { one++; if (/"ORD-\d{4}"/.test(first!.arguments)) format++; }
      }
      console.log(`${name.padEnd(6)} right tool: ${ok} of ${results.length}   order number in the right format: ${format} of ${one}`);
      for (const [w, n] of wrong) console.log(`         ${n}× ${w}`);
    }
  },
  /** A model that only ever asks for tools. */
  async runaway() {
    let n = 0;
    const fetch = (async (_u: unknown, init: RequestInit) => {
      const body = JSON.parse(String(init.body)); n++;
      console.log(`model call ${n}   tool_choice=${body.tool_choice}`);
      const output = body.tool_choice === 'none' ? [{ type: 'message', role: 'assistant', id: 'm', status: 'completed', content: [{ type: 'output_text', text: 'Here is what I know so far.', annotations: [] }] }]
        : [{ type: 'function_call', id: `fc_${n}`, call_id: `call_${n}`, name: 'list_orders', arguments: '{"limit":1}', status: 'completed' }];
      return Response.json({ id: 'r', object: 'response', model: 'o', status: 'completed', output, usage: { input_tokens: 1, output_tokens: 1 } });
    }) as unknown as typeof globalThis.fetch;
    const a = await answerWithTools(new OpenAiProvider('o', 'test-key', { fetch, maxRetries: 0 }), orderTools, anna, [{ role: 'user', content: 'Hi' }]);
    console.log(`tool calls ${a.trace.length}, answer: ${JSON.stringify(a.text)}`);
  },
};
const run = process.argv[2];
if (!run || !runs[run]) { console.error(`usage: npm run l10 -- <${Object.keys(runs).join(' | ')}>`); process.exit(1); }
await runs[run]!();
