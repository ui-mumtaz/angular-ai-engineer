/** Lesson 6 runs. Usage: npm run l06 -- <stops | requests | switch | fallback | deadline>  (fallback makes one real OpenAI call; the rest use a fake network). */
import { triageTicket } from '../src/triage/triage.service.js';
import { MOCK_TRIAGE } from '../src/triage/triage.schema.js';
import { ClaudeProvider } from '../src/ai/claude.provider.js';
import type { AiProvider } from '../src/ai/contract.js';
import { FallbackProvider } from '../src/ai/fallback.provider.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import type { ProviderError } from '../src/ai/provider-error.js';
import { loadConfig } from '../src/config.js';

const [run] = process.argv.slice(2);
const TICKET = 'I was charged twice for order PD-1042. Please give me my money back!';
const REQ = { instructions: 'Be brief.', input: 'Hi', maxOutputTokens: 100 };

/** Real SDK, fake network: answers with `status` and `body`, and remembers what the SDK sent. */
const net = (body: unknown, status = 200, waitMs = 0) => {
  const sent: { url: string; body: any }[] = [];
  const f = (async (url: any, init: any) => {
    sent.push({ url: String(url), body: JSON.parse(init.body) });
    await new Promise((ok, no) => { const t = setTimeout(ok, waitMs); init.signal?.addEventListener('abort', () => { clearTimeout(t); no(init.signal.reason); }); });
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { f, sent };
};
const claudeBody = (text: string, stop_reason = 'end_turn') => ({ id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason, content: [{ type: 'text', text }], usage: { input_tokens: 1, output_tokens: 1 } });
const openaiBody = (text: string, status = 'completed', reason?: string) => ({ id: 'r', object: 'response', status, model: 'gpt-6-luna', incomplete_details: reason ? { reason } : null, output: [{ type: 'message', id: 'm', role: 'assistant', content: [{ type: 'output_text', text, annotations: [] }] }], usage: { input_tokens: 1, output_tokens: 1 } });
const claude = (n: { f: typeof fetch }, maxRetries = 0) => new ClaudeProvider('claude-haiku-5-5', 'test-key', { fetch: n.f, maxRetries });
const openai = (n: { f: typeof fetch }) => new OpenAiProvider('gpt-6-luna', 'test-key', { fetch: n.f, maxRetries: 0 });

const runs: Record<string, () => Promise<void>> = {
  /** Every way to stop, translated into our four words. */
  async stops() {
    for (const r of ['end_turn', 'stop_sequence', 'max_tokens', 'model_context_window_exceeded', 'refusal', 'pause_turn', 'tool_use', 'schema_enforcement_failed']) {
      console.log(`claude  ${r.padEnd(42)} -> ${(await claude(net(claudeBody('Half an ans', r))).generateText(REQ)).finish}`);
    }
    for (const [s, r] of [['completed'], ['incomplete', 'max_output_tokens'], ['incomplete', 'content_filter'], ['incomplete', 'reasoning_deadline_exceeded'], ['cancelled']]) {
      console.log(`openai  ${`${s}${r ? '/' + r : ''}`.padEnd(42)} -> ${(await openai(net(openaiBody('Half an ans', s, r))).generateText(REQ)).finish}`);
    }
  },
  /** One application request, two vendor requests. */
  async requests() {
    const o = net(openaiBody('Hello')), c = net(claudeBody('Hello'));
    await openai(o).generateText(REQ); await claude(c).generateText(REQ);
    for (const s of [o.sent[0], c.sent[0]]) console.log(`POST ${s.url}\n${JSON.stringify(s.body, null, 2)}\n`);
  },
  /** The same feature on both providers: the calling code doesn't change. */
  async switch() {
    const good = JSON.stringify(MOCK_TRIAGE);
    for (const p of [openai(net(openaiBody(good))), claude(net(claudeBody(good)))] as AiProvider[]) {
      const r = await triageTicket(p, TICKET);
      console.log(`${r.provider.padEnd(7)} ${r.model.padEnd(17)} category=${r.data.category} needsHumanApproval=${r.data.needsHumanApproval}`);
    }
  },
  /** Claude is "down" (fake 529), OpenAI is real. */
  async fallback() {
    const cfg = loadConfig();
    const down = net({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }, 529);
    const live = new OpenAiProvider(cfg.OPENAI_MODEL, cfg.OPENAI_API_KEY!.reveal());
    const p = new FallbackProvider(claude(down), live, (e, to) => console.log(`[fallback] from=${e.provider} kind=${e.kind} status=${e.status} to=${to.name}`));
    const r = await triageTicket(p, TICKET);
    console.log(`answered by ${r.provider} (${r.model}) in=${r.usage?.inputTokens} out=${r.usage?.outputTokens}`);
    console.log(JSON.stringify(r.data));
    // A wrong key is our mistake: no second provider, no hiding.
    const wrongKey = net({ type: 'error', error: { type: 'authentication_error', message: 'x' } }, 401);
    await triageTicket(new FallbackProvider(claude(wrongKey), live, () => console.log('[fallback] used')), TICKET)
      .catch((e: ProviderError) => console.log(`\nwrong key: kind=${e.kind} status=${e.status}, fallback not used`));
  },
  /** A slow first provider spends the time that the second one needs. */
  async deadline() {
    for (const limit of [30_000, 1_000]) {
      const slow = new ClaudeProvider('claude-haiku-5-5', 'test-key', { fetch: net(claudeBody('late'), 200, 60_000).f, maxRetries: 0, timeoutMs: limit });
      const p = new FallbackProvider(slow, openai(net(openaiBody('Hello'), 200, 200)));
      const started = performance.now();
      const out = await p.generateText(REQ, AbortSignal.timeout(3_000)).then((r) => `answered by ${r.provider}`, (e: ProviderError) => `failed kind=${e.kind}`);
      console.log(`deadline 3 s, first provider may take ${limit / 1000} s: ${out} after ${((performance.now() - started) / 1000).toFixed(1)} s`);
    }
  },
};
if (!runs[run]) { console.error(`Usage: npm run l06 -- <${Object.keys(runs).join(' | ')}>`); process.exit(1); }
await runs[run]();
