import type { AiProvider } from './contract.js';
import type { AppConfig } from '../config.js';
import { OpenAiProvider } from './openai.provider.js';
import { ClaudeProvider } from './claude.provider.js';
import { MockClaudeProvider } from './mock-claude.provider.js';
import { MOCK_TRIAGE } from '../triage/triage.schema.js';

/** Provider selection is backend configuration — never a browser decision. */
export function selectProvider(config: AppConfig): AiProvider {
  if (config.AI_PROVIDER === 'openai') {
    // loadConfig() already guaranteed the key exists; reveal() happens here, once.
    return new OpenAiProvider(config.OPENAI_MODEL, config.OPENAI_API_KEY!.reveal());
  }
  return config.ANTHROPIC_API_KEY
    ? new ClaudeProvider(config.ANTHROPIC_MODEL, config.ANTHROPIC_API_KEY.reveal())
    : new MockClaudeProvider(MOCK_TRIAGE);
}
