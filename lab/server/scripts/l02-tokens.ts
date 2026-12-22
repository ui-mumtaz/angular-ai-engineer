/** Lesson 2 experiments. Usage: npm run l02 -- <count|inference|limit|effort|varies|budget> (real calls, tiny cost). */
import OpenAI from 'openai';
import { fitToBudget } from '../src/ai/context-budget.js';
import type { ChatMessage } from '../src/ai/contract.js';
import { costUsd } from '../src/ai/pricing.js';
import { loadConfig } from '../src/config.js';

const cfg = loadConfig();
const client = new OpenAI({ apiKey: cfg.OPENAI_API_KEY!.reveal(), timeout: 60_000, maxRetries: 1 });
const model = cfg.OPENAI_MODEL;
const count = async (instructions: string, input: ChatMessage[]) =>
  (await client.responses.inputTokens.count({ model, instructions: instructions || undefined, input })).input_tokens;
const one = (content: string): ChatMessage[] => [{ role: 'user', content }];
const usd = (n: number) => `$${n.toFixed(6)}`;

const usageOf = (r: OpenAI.Responses.Response) => {
  const u = r.usage!;
  const cached = u.input_tokens_details?.cached_tokens ?? 0;
  const bill = { inputTokens: u.input_tokens, cachedInputTokens: cached, outputTokens: u.output_tokens };
  return `in=${u.input_tokens} cached=${cached} out=${u.output_tokens} reasoning=${u.output_tokens_details?.reasoning_tokens ?? 0} cost=${usd(costUsd(model, bill))}`;
};

const experiments: Record<string, () => Promise<void>> = {
  async count() {
    const base = await count('', one('a'));
    console.log(`model=${model}  one-character message = ${base} tokens (includes message framing)`);
    const samples: Record<string, string> = {
      english: 'The customer was charged twice and wants the duplicate payment refunded today.',
      typescript: "const total = items.filter((i) => i.active).reduce((sum, i) => sum + i.price, 0);",
      json: JSON.stringify({ ticketId: 'T-4471', category: 'billing', priority: 'high', refundRequested: true }),
      uuid: '557be869-1c0d-4a5e-9f3b-7a2d1e8c4b60',
      hindi: 'ग्राहक से दो बार शुल्क लिया गया और वह आज ही रिफंड चाहता है।',
      emoji: '😡😡😡 💳💳 🙏',
    };
    for (const [name, text] of Object.entries(samples)) {
      const t = (await count('', one(text))) - base + 1;
      const chars = [...text].length;
      console.log(`${name.padEnd(11)} chars=${String(chars).padStart(3)}  tokens~${String(t).padStart(3)}  chars/token=${(chars / t).toFixed(1)}`);
    }
  },
  async inference() {
    const instructions = 'You are a support assistant. Answer in one short sentence.';
    const input = one('How do I reset my password?');
    console.log(`counted before the call: ${await count(instructions, input)} input tokens`);
    const t = performance.now();
    const r = await client.responses.create({ model, instructions, input });
    console.log(`status=${r.status} ms=${Math.round(performance.now() - t)} ${usageOf(r)}`);
    console.log(`text: ${r.output_text}`);
  },
  async limit() {
    for (const max_output_tokens of [16, 64, 2000]) {
      const r = await client.responses.create({ model, max_output_tokens, input: 'List five common causes of duplicate card charges, one line each.' });
      console.log(`max_output_tokens=${max_output_tokens} status=${r.status} reason=${r.incomplete_details?.reason ?? '-'} ${usageOf(r)} textChars=${r.output_text.length}`);
    }
  },
  async effort() {
    const input = 'A plan costs $29 a month. A customer was charged on the 3rd and 5th, got 20% off the first charge, and one charge must be refunded in full. If we refund the larger one, how much did they pay? Reply with the amount only.';
    for (const effort of ['none', 'low', 'medium', 'high'] as const) {
      const t = performance.now();
      const r = await client.responses.create({ model, reasoning: { effort }, input });
      console.log(`effort=${effort.padEnd(6)} ms=${String(Math.round(performance.now() - t)).padStart(5)} ${usageOf(r)} answer=${JSON.stringify(r.output_text)}`);
    }
  },
  async varies() {
    for (let i = 1; i <= 3; i++) {
      const r = await client.responses.create({ model, input: 'Write one friendly sentence telling a customer their refund is approved.' });
      console.log(`run ${i}: ${r.output_text}`);
    }
  },
  async budget() {
    const history: ChatMessage[] = Array.from({ length: 40 }, (_, i) => ({
      role: i % 2 ? 'assistant' : 'user',
      content: `Turn ${i + 1}: ${'The invoice shows a duplicate line and the customer has attached a bank statement. '.repeat(3)}`,
    }));
    history.push({ role: 'user', content: 'So, will I get my refund today?' });
    let calls = 0;
    const counter = (i: string, m: ChatMessage[]) => { calls++; return count(i, m); };
    const full = await count('You are a support assistant.', history);
    const r = await fitToBudget(counter, 'You are a support assistant.', history, 1000);
    console.log(`messages=${history.length} fullTokens=${full} budget=1000`);
    console.log(`kept=${r.messages.length} dropped=${r.dropped} inputTokens=${r.inputTokens} countingCalls=${calls}`);
    console.log(`last kept: ${r.messages.at(-1)?.content}`);
  },
};

const run = experiments[process.argv[2] ?? ''];
if (!run) { console.error(`Pick one: ${Object.keys(experiments).join(', ')}`); process.exit(1); }
await run();
