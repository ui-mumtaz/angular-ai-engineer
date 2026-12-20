import type { z } from 'zod';
import type { AiProvider, ChatMessage, StreamEvent, StructuredRequest, StructuredResult } from './contract.js';

/**
 * Used when AI_PROVIDER=claude and no ANTHROPIC_API_KEY is set.
 * Clearly labelled as a mock: it proves the contract, not Claude's behaviour.
 */
export class MockClaudeProvider implements AiProvider {
  readonly name = 'claude-mock' as const;
  readonly model = 'mock (no Anthropic key)';

  constructor(private readonly fixture: unknown) {}

  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<StructuredResult<z.infer<S>>> {
    return { data: req.schema.parse(this.fixture), provider: this.name, model: this.model };
  }

  async *streamText(_i: string, _m: ChatMessage[]): AsyncIterable<StreamEvent> {
    for (const word of '[mock Claude] Same contract, different adapter.'.split(' ')) {
      yield { type: 'delta', text: word + ' ' };
    }
    yield { type: 'done', provider: this.name, model: this.model };
  }
}
