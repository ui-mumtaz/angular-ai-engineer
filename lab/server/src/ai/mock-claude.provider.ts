import type { z } from 'zod';
import type { AiProvider, ChatMessage, StreamEvent, StructuredRequest, StructuredResult, TextRequest, TextResult } from './contract.js';
import { readStructured } from './structured.js';

/**
 * Used when AI_PROVIDER=claude and no ANTHROPIC_API_KEY is set.
 * Clearly labelled as a mock: it proves the contract, not Claude's behaviour.
 */
export class MockClaudeProvider implements AiProvider {
  readonly name = 'claude-mock' as const;
  readonly model = 'mock (no Anthropic key)';

  constructor(private readonly fixture: unknown) {}

  async generateText(_req: TextRequest): Promise<TextResult> {
    return { text: '[mock Claude] Same contract, different adapter.', finish: 'complete', provider: this.name, model: this.model };
  }

  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<StructuredResult<z.infer<S>>> {
    return readStructured(req.schema, { text: JSON.stringify(this.fixture), finish: 'complete', provider: this.name, model: this.model });
  }

  async *streamText(_i: string, _m: ChatMessage[]): AsyncIterable<StreamEvent> {
    for (const word of '[mock Claude] Same contract, different adapter.'.split(' ')) {
      yield { type: 'delta', text: word + ' ' };
    }
    yield { type: 'done', provider: this.name, model: this.model, finish: 'complete' };
  }
}
