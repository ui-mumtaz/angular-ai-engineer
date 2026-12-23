import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { ConfigError, Secret, describeConfig, loadConfig } from './config.js';

const FAKE = 'test-key-DO-NOT-USE-123';

test('a missing key fails fast at startup and names the variable', () => {
  assert.throws(() => loadConfig({ AI_PROVIDER: 'openai' }), (e: unknown) =>
    e instanceof ConfigError && /OPENAI_API_KEY: required/.test(e.message));
});

test('every config problem is reported at once, without echoing values', () => {
  try {
    loadConfig({ AI_PROVIDER: 'gemini', PORT: 'abc', OPENAI_API_KEY: FAKE });
    assert.fail('expected ConfigError');
  } catch (e) {
    const msg = (e as Error).message;
    assert.match(msg, /AI_PROVIDER/);
    assert.match(msg, /PORT/);
    assert.ok(!msg.includes(FAKE), 'the key value must never appear in an error');
  }
});

test('a Secret never prints its value: string, JSON or console', () => {
  const s = new Secret(FAKE);
  assert.equal(`${s}`, '[redacted]');
  assert.equal(JSON.stringify({ s }), '{"s":"[redacted]"}');
  assert.ok(!inspect({ s }).includes(FAKE));
  assert.equal(s.reveal(), FAKE);
});

test('describeConfig reports presence, never values', () => {
  const d = describeConfig(loadConfig({ OPENAI_API_KEY: FAKE }));
  assert.equal(d.openai.key, 'set');
  assert.deepEqual([d.anthropic.key, d.fallback], ['missing', 'none']);
  assert.ok(!JSON.stringify(d).includes(FAKE));
});
