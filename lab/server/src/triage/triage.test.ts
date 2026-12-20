import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AiProvider } from '../ai/contract.js';
import { MockClaudeProvider } from '../ai/mock-claude.provider.js';
import { selectProvider } from '../ai/select-provider.js';
import { loadConfig } from '../config.js';
import { triageTicket } from './triage.service.js';
import { MOCK_TRIAGE } from './triage.schema.js';

test('a valid structured result passes runtime validation', async () => {
  const result = await triageTicket(new MockClaudeProvider(MOCK_TRIAGE), 'I was charged twice!');
  assert.equal(result.data.category, 'billing');
  assert.equal(result.data.needsHumanApproval, true);
});

test('model output that breaks the schema is rejected, not trusted', async () => {
  const bad = new MockClaudeProvider({ ...MOCK_TRIAGE, priority: 'critical!!' });
  await assert.rejects(() => triageTicket(bad, 'I was charged twice!'));
});

test('empty and oversized tickets never reach the provider', async () => {
  let called = false;
  const spy = { generateStructured: async () => { called = true; } } as unknown as AiProvider;
  await assert.rejects(() => triageTicket(spy, '   '), RangeError);
  await assert.rejects(() => triageTicket(spy, 'x'.repeat(4001)), RangeError);
  assert.equal(called, false);
});

test('provider selection is backend config; Claude without a key is a labelled mock', () => {
  assert.equal(selectProvider(loadConfig({ AI_PROVIDER: 'claude' })).name, 'claude-mock');
  assert.equal(selectProvider(loadConfig({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test' })).name, 'openai');
  assert.throws(() => loadConfig({ AI_PROVIDER: 'openai' }), /OPENAI_API_KEY: required when AI_PROVIDER=openai/);
  assert.throws(() => loadConfig({ AI_PROVIDER: 'gemini' }), /AI_PROVIDER/);
});
