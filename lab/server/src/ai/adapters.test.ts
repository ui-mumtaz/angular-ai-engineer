import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerQuestion } from '../answer/answer.service.js';
import { ClaudeProvider } from './claude.provider.js';
import type { AiProvider, TextResult } from './contract.js';
import { OpenAiProvider } from './openai.provider.js';
import { ProviderError, toHttp } from './provider-error.js';

// The real SDKs run; only the network is fake. Bodies follow each provider's documented response shape.
const FAKE = 'test-key-DO-NOT-USE-789';
const reply = (status: number, body: unknown, headers: Record<string, string> = {}) => {
  const seen: { url: string; body: any }[] = [];
  const f = (async (url: any, init: any) => {
    seen.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
  }) as typeof fetch;
  return { f, seen };
};
const openaiBody = (text: string, extra = {}) => ({
  id: 'resp_1', object: 'response', status: 'completed', model: 'gpt-6-luna', incomplete_details: null,
  output: text ? [{ type: 'message', id: 'm', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] }] : [],
  usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 }, ...extra,
});
const claudeBody = (text: string, stop_reason = 'end_turn') => ({
  id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason, stop_sequence: null,
  content: text ? [{ type: 'text', text }] : [], usage: { input_tokens: 10, output_tokens: 5 },
});
const REQ = { instructions: 'Be brief.', input: 'Hi', maxOutputTokens: 100 };

const vendors = [
  { name: 'openai', make: (f: typeof fetch) => new OpenAiProvider('gpt-6-luna', FAKE, { fetch: f, maxRetries: 0 }),
    ok: openaiBody('Hello'), cut: openaiBody('', { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } }), idHeader: 'x-request-id' },
  { name: 'claude', make: (f: typeof fetch) => new ClaudeProvider('claude-haiku-5-5', FAKE, { fetch: f, maxRetries: 0 }),
    ok: claudeBody('Hello'), cut: claudeBody('', 'max_tokens'), idHeader: 'request-id' },
];

for (const v of vendors) {
  test(`${v.name}: a finished answer has the same shape as every other provider`, async () => {
    const r = await v.make(reply(200, v.ok, { [v.idHeader]: 'req_abc' }).f).generateText(REQ);
    assert.deepEqual([r.text, r.finish, r.usage, r.providerRequestId], ['Hello', 'complete', { inputTokens: 10, outputTokens: 5 }, 'req_abc']);
  });
  test(`${v.name}: running out of output tokens is finish=length, not an exception`, async () => {
    const r = await v.make(reply(200, v.cut).f).generateText(REQ);
    assert.deepEqual([r.text, r.finish], ['', 'length']);
  });
  test(`${v.name}: 401 and 429 become auth and rate_limit, and never carry the key`, async () => {
    for (const [status, kind] of [[401, 'auth'], [429, 'rate_limit'], [500, 'unavailable']] as const) {
      const p = v.make(reply(status, { error: { type: 'x', message: `bad key ${FAKE}` } }).f);
      await assert.rejects(p.generateText(REQ), (e: ProviderError) => e.kind === kind && !e.message.includes(FAKE));
    }
  });
}

test('each adapter sends its own vendor format', async () => {
  const o = reply(200, vendors[0].ok), c = reply(200, vendors[1].ok);
  await vendors[0].make(o.f).generateText(REQ);
  await vendors[1].make(c.f).generateText(REQ);
  assert.deepEqual([o.seen[0].url, c.seen[0].url], ['https://api.openai.com/v1/responses', 'https://api.anthropic.com/v1/messages']);
  assert.deepEqual([o.seen[0].body.instructions, o.seen[0].body.max_output_tokens, o.seen[0].body.store], ['Be brief.', 100, false]);
  assert.deepEqual([c.seen[0].body.system, c.seen[0].body.max_tokens], ['Be brief.', 100]);
});

// A provider that never answers: it only reacts when the SDK gives up.
const hanging = () => {
  let calls = 0;
  const f = ((_u: any, init: any) => new Promise((_ok, fail) => {
    calls++;
    init.signal.addEventListener('abort', () => fail(init.signal.reason ?? new Error('aborted')));
  })) as unknown as typeof fetch;
  return { f, calls: () => calls };
};
test('a timeout is per attempt: two retries mean three waits', async () => {
  const h = hanging();
  const p = new OpenAiProvider('gpt-6-luna', FAKE, { fetch: h.f, timeoutMs: 20, maxRetries: 2 });
  await assert.rejects(p.generateText(REQ), (e: ProviderError) => e.kind === 'timeout');
  assert.equal(h.calls(), 3);
});
test('one deadline covers every attempt, for both providers', async () => {
  for (const P of [OpenAiProvider, ClaudeProvider]) {
    const h = hanging();
    const started = performance.now();
    await assert.rejects(answerQuestion(new P('m', FAKE, { fetch: h.f, timeoutMs: 10_000 }), 'Hi', { deadlineMs: 50 }),
      (e: ProviderError) => e.kind === 'timeout');
    assert.ok(performance.now() - started < 2_000);
    assert.equal(h.calls(), 1);
  }
});

const scripted = (...results: Partial<TextResult>[]) => {
  const caps: number[] = [];
  const p = { generateText: async (r: { maxOutputTokens: number }) => { caps.push(r.maxOutputTokens); return results[caps.length - 1]; } };
  return { p: p as unknown as AiProvider, caps };
};
test('an empty truncated answer is retried once with a higher cap, and only once', async () => {
  const s = scripted(
    { text: '', finish: 'length', usage: { inputTokens: 10, outputTokens: 100 } },
    { text: '', finish: 'length', usage: { inputTokens: 10, outputTokens: 400 } });
  const r = await answerQuestion(s.p, 'Hi', { maxOutputTokens: 100 });
  assert.deepEqual([r.attempts, s.caps], [2, [100, 400]]);
  assert.deepEqual(r.usage, { inputTokens: 20, outputTokens: 500 }); // the empty attempt is on the bill too
});
test('a partial answer is returned as partial, without a second bill', async () => {
  const s = scripted({ text: 'Half an ans', finish: 'length' });
  assert.equal((await answerQuestion(s.p, 'Hi', { maxOutputTokens: 100 })).attempts, 1);
});
test('the browser never learns that our key is wrong', () => {
  const h = toHttp(new ProviderError('auth', 'openai', 401));
  assert.deepEqual([h.status, h.body.code, h.body.retryable], [502, 'failed', false]);
});
