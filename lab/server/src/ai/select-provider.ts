import type { AiProvider } from './contract.js';
import { OpenAiProvider } from './openai.provider.js';
import { ClaudeProvider } from './claude.provider.js';
import { MockClaudeProvider } from './mock-claude.provider.js';
import { MOCK_TRIAGE } from '../triage/triage.schema.js';

/** Provider selection is backend configuration — never a browser decision. */
export function selectProvider(env: NodeJS.ProcessEnv = process.env): AiProvider {
  const choice = env.AI_PROVIDER ?? 'openai';
  if (choice === 'openai') {
    if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set (see .env.example)');
    return new OpenAiProvider(env.OPENAI_MODEL ?? 'gpt-6-luna', env.OPENAI_API_KEY);
  }
  if (choice === 'claude') {
    return env.ANTHROPIC_API_KEY
      ? new ClaudeProvider(env.ANTHROPIC_MODEL ?? 'claude-haiku-5-5', env.ANTHROPIC_API_KEY)
      : new MockClaudeProvider(MOCK_TRIAGE);
  }
  throw new Error(`Unknown AI_PROVIDER "${choice}" (expected openai | claude)`);
}
