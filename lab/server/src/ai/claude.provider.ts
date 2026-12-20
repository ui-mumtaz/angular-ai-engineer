import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';
import type { AiProvider, ChatMessage, StreamEvent, StructuredRequest, StructuredResult } from './contract.js';

/** Secondary provider: Anthropic Messages API, behind the same contract. */
export class ClaudeProvider implements AiProvider {
  readonly name = 'claude' as const;
  private readonly client: Anthropic;

  constructor(readonly model: string, apiKey: string) {
    this.client = new Anthropic({ apiKey, timeout: 30_000, maxRetries: 2 });
  }

  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<StructuredResult<z.infer<S>>> {
    const message = await this.client.messages.parse({
      model: this.model,
      max_tokens: 1024,
      system: req.instructions,
      messages: [{ role: 'user', content: req.input }],
      output_config: { format: zodOutputFormat(req.schema) },
    });
    if (message.stop_reason !== 'end_turn' || message.parsed_output == null) {
      throw new Error(`No parsed output (stop_reason: ${message.stop_reason})`);
    }
    return {
      data: req.schema.parse(message.parsed_output),
      provider: this.name,
      model: message.model,
      usage: { inputTokens: message.usage.input_tokens, outputTokens: message.usage.output_tokens },
    };
  }

  async *streamText(instructions: string, messages: ChatMessage[], signal?: AbortSignal): AsyncIterable<StreamEvent> {
    const stream = this.client.messages.stream(
      { model: this.model, max_tokens: 1024, system: instructions, messages },
      { signal },
    );
    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield { type: 'delta', text: event.delta.text };
      }
    }
    const final = await stream.finalMessage();
    yield {
      type: 'done', provider: this.name, model: final.model,
      usage: { inputTokens: final.usage.input_tokens, outputTokens: final.usage.output_tokens },
    };
  }
}
