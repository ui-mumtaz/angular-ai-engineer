import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { loadConfig } from '../config.js';
import { ClaudeProvider } from './claude.provider.js';
import type { AiProvider, Finish } from './contract.js';
import { FallbackProvider } from './fallback.provider.js';
import { MockClaudeProvider } from './mock-claude.provider.js';
import { OpenAiProvider } from './openai.provider.js';
import type { ProviderError } from './provider-error.js';
import { FIRST, selectProvider } from './select-provider.js';

// One list of promises, checked against everything that calls itself an AiProvider. Real SDKs, fake network.
type Net = { status?: number; body?: unknown };
type Stop = 'done' | 'cut' | 'refused' | 'new'; // new: documented by Anthropic, but missing in our SDK version's types
const net = (n: Net) => {
  let calls = 0;
  const f = (async () => { calls++; return new Response(JSON.stringify(n.body ?? { error: { message: 'x' } }), { status: n.status ?? 200, headers: { 'content-type': 'application/json' } }); }) as unknown as typeof fetch;
  return { f, calls: () => calls };
};
const openaiSays = (text: string, stop: Stop = 'done'): Net => ({ body: {
  id: 'r', object: 'response', model: 'o', status: { done: 'completed', cut: 'incomplete', refused: 'completed', new: 'a_new_status' }[stop],
  incomplete_details: stop === 'cut' ? { reason: 'max_output_tokens' } : null,
  output: [{ type: 'message', id: 'm', role: 'assistant', content: [stop === 'refused' ? { type: 'refusal', refusal: text } : { type: 'output_text', text, annotations: [] }] }],
  usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 } } });
const claudeSays = (text: string, stop: Stop = 'done'): Net => ({ body: {
  id: 'm', type: 'message', role: 'assistant', model: 'c', stop_reason: { done: 'end_turn', cut: 'max_tokens', refused: 'refusal', new: 'schema_enforcement_failed' }[stop],
  content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 5 } } });
const openai = (n: Net) => { const x = net(n); return { p: new OpenAiProvider('o', 'test-key', { fetch: x.f, maxRetries: 0 }), calls: x.calls }; };
const claude = (n: Net) => { const x = net(n); return { p: new ClaudeProvider('c', 'test-key', { fetch: x.f, maxRetries: 0 }), calls: x.calls }; };
const down: Net = { status: 529 };

const providers: { name: string; make: (text: string, stop?: Stop) => AiProvider; fail: (status: number) => AiProvider }[] = [
  { name: 'openai', make: (t, s) => openai(openaiSays(t, s)).p, fail: (status) => openai({ status }).p },
  { name: 'claude', make: (t, s) => claude(claudeSays(t, s)).p, fail: (status) => claude({ status }).p },
  { name: 'claude, then openai', make: (t, s) => new FallbackProvider(claude(down).p, openai(openaiSays(t, s)).p), fail: (status) => new FallbackProvider(claude({ status }).p, openai({ status }).p) },
];

const REQ = { instructions: 'Be brief.', input: 'Hi', maxOutputTokens: 100 };
const Shape = z.object({ city: z.string() });
const ASK = { ...REQ, schema: Shape, schemaName: 'shape' };

for (const v of providers) {
  test(`contract · ${v.name}: text, finish and usage always look the same`, async () => {
    const finish: Record<Stop, Finish> = { done: 'complete', cut: 'length', refused: 'blocked', new: 'unknown' };
    for (const stop of ['done', 'cut', 'refused', 'new'] as const) {
      const r = await v.make('Hello', stop).generateText(REQ);
      assert.equal(r.finish, finish[stop], `stop=${stop}`);
      assert.deepEqual(r.usage, { inputTokens: 10, outputTokens: 5 });
    }
  });
  test(`contract · ${v.name}: structured data is typed, or it is an error`, async () => {
    assert.deepEqual((await v.make('{"city":"Delhi"}').generateStructured(ASK)).data, { city: 'Delhi' });
    for (const [text, stop] of [['{"city":7}', 'done'], ['not json', 'done'], ['{"city":"Delhi"}', 'cut'], ['{"city":"Delhi"}', 'new']] as const) {
      await assert.rejects(v.make(text, stop).generateStructured(ASK), (e: ProviderError) => e.kind === 'bad_output');
    }
  });
  test(`contract · ${v.name}: failures use one vocabulary`, async () => {
    for (const [status, kind] of [[400, 'bad_request'], [401, 'auth'], [429, 'rate_limit'], [500, 'unavailable'], [529, 'unavailable']] as const) {
      await assert.rejects(v.fail(status).generateText(REQ), (e: ProviderError) => e.kind === kind);
    }
  });
}

test('fallback: used when the first provider is busy or down, and the result says who answered', async () => {
  for (const status of [429, 500, 529]) {
    const seen: string[] = [];
    const p = new FallbackProvider(claude({ status }).p, openai(openaiSays('Hello')).p, (e, to) => seen.push(`${e.provider}:${e.kind}>${to.name}`));
    assert.equal((await p.generateText(REQ)).provider, 'openai');
    assert.deepEqual(seen, [`claude:${status === 429 ? 'rate_limit' : 'unavailable'}>openai`]);
  }
});
test('fallback: never hides a wrong key, a bad request or a bad answer', async () => {
  for (const status of [400, 401]) {
    const second = openai(openaiSays('Hello'));
    await assert.rejects(new FallbackProvider(claude({ status }).p, second.p).generateText(REQ));
    assert.equal(second.calls(), 0);
  }
  const second = openai(openaiSays('{"city":"Delhi"}'));
  await assert.rejects(new FallbackProvider(claude(claudeSays('not json')).p, second.p).generateStructured(ASK), (e: ProviderError) => e.kind === 'bad_output');
  assert.equal(second.calls(), 0);
});
test('fallback: a refusal is an answer, not a failure', async () => {
  const second = openai(openaiSays('Hello'));
  assert.equal((await new FallbackProvider(claude(claudeSays('No.', 'refused')).p, second.p).generateText(REQ)).finish, 'blocked');
  assert.equal(second.calls(), 0);
});
test('fallback: no second call when the shared deadline is over', async () => {
  const second = openai(openaiSays('Hello'));
  await assert.rejects(new FallbackProvider(claude(down).p, second.p).generateText(REQ, AbortSignal.abort()));
  assert.equal(second.calls(), 0);
});
test('fallback: the first provider can never use up the whole deadline', () => {
  assert.ok(FIRST.timeoutMs! * (FIRST.maxRetries! + 1) <= 45_000 / 2);
});

test('config: claude needs a key, and the mock has to be asked for by name', () => {
  assert.throws(() => loadConfig({ AI_PROVIDER: 'claude' }), /ANTHROPIC_API_KEY: required when AI_PROVIDER=claude/);
  assert.ok(selectProvider(loadConfig({ AI_PROVIDER: 'claude-mock' })) instanceof MockClaudeProvider);
});
test('config: a fallback needs its own key, a different provider, and is never a mock', () => {
  const base = { AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test-key' };
  assert.throws(() => loadConfig({ ...base, AI_FALLBACK: 'claude' }), /ANTHROPIC_API_KEY: required when AI_FALLBACK=claude/);
  assert.throws(() => loadConfig({ ...base, AI_FALLBACK: 'openai' }), /AI_FALLBACK: must be a different provider/);
  assert.throws(() => loadConfig({ ...base, AI_FALLBACK: 'claude-mock' }), /AI_FALLBACK/);
  assert.equal(loadConfig({ ...base, AI_FALLBACK: '' }).AI_FALLBACK, undefined); // an empty line in .env means "none"
  assert.ok(selectProvider(loadConfig({ ...base, AI_FALLBACK: 'claude', ANTHROPIC_API_KEY: 'test-key' })) instanceof FallbackProvider);
});
