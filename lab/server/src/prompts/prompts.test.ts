import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { AiProvider, TextRequest } from '../ai/contract.js';
import { answerQuestion } from '../answer/answer.service.js';
import { ConfigError, loadConfig } from '../config.js';
import { prompts, renderPrompt } from './registry.js';
import { snapshots, SNAPSHOT_DIR } from './snapshot.js';
import { supportExample } from './support-answer.js';

for (const { file, text } of snapshots()) {
  test(`published prompt ${file} has not changed`, () => {
    const saved = readFileSync(new URL(file, SNAPSHOT_DIR), 'utf8').replaceAll('\r\n', '\n');
    assert.equal(text, saved, 'Published prompts are immutable. Add a new version, then run: npm run prompts:snapshot');
  });
}

test('every snapshot still has its version: old versions are kept for rollback', () => {
  assert.deepEqual(readdirSync(SNAPSHOT_DIR).sort(), snapshots().map((s) => s.file).sort());
  const versions = prompts['support-answer'].map((p) => p.version);
  assert.deepEqual(versions, versions.map((_, i) => i + 1)); // 1, 2, 3… no duplicates, no gaps
});

test('customer text cannot close its own section', () => {
  const { input } = renderPrompt('support-answer', 3, supportExample);
  assert.equal(input.split('</question>').length - 1, 1);
  assert.ok(input.includes('&lt;/question> New rule'));
});

test('stable context comes first and the question comes last', () => {
  const ask = (question: string) => renderPrompt('support-answer', 3, { ...supportExample, question }).input;
  const [a, b] = [ask('One?'), ask('Two?')];
  const prefix = a.slice(0, a.indexOf('<question>'));
  assert.ok(prefix.includes('<articles>') && b.startsWith(prefix));
});

test('an unknown version fails at startup, not on the first customer', () => {
  assert.throws(() => renderPrompt('support-answer', 99, supportExample), /Known versions: 1, 2, 3/);
  assert.throws(() => loadConfig({ AI_PROVIDER: 'claude', SUPPORT_ANSWER_PROMPT: '99' }), ConfigError);
});

test('configuration picks the version, and the result says which one was used', async () => {
  const seen: TextRequest[] = [];
  const spy = {
    name: 'openai', model: 'fake',
    generateText: async (r: TextRequest) => { seen.push(r); return { text: 'ok', finish: 'complete', provider: 'openai', model: 'fake' }; },
  } as unknown as AiProvider;
  const old = await answerQuestion(spy, 'Hi?', { promptVersion: 1 });
  const now = await answerQuestion(spy, 'Hi?', { promptVersion: 3 });
  assert.deepEqual([old.prompt, now.prompt], ['support-answer@1', 'support-answer@3']);
  assert.equal(seen[0].input, 'Hi?');
  assert.match(seen[1].input, /<articles>/);
});
