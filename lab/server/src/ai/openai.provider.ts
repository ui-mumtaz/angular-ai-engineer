import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { z } from 'zod';
import type { AiProvider, ChatMessage, StreamEvent, StructuredRequest, StructuredResult } from './contract.js';

/** Primary provider: OpenAI Responses API. */
export class OpenAiProvider implements AiProvider {
  readonly name = 'openai' as const;
  private readonly client: OpenAI;

  constructor(readonly model: string, apiKey: string) {
    this.client = new OpenAI({ apiKey, timeout: 30_000, maxRetries: 2 });
  }

  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<StructuredResult<z.infer<S>>> {
    const response = await this.client.responses.parse({
      model: this.model,
      instructions: req.instructions,
      input: req.input,
      text: { format: zodTextFormat(req.schema, req.schemaName) },
    });
    if (response.output_parsed == null) throw new Error(`No parsed output (status: ${response.status})`);
    return {
      // Model output is untrusted: validate again at runtime with our own schema.
      data: req.schema.parse(response.output_parsed),
      provider: this.name,
      model: response.model,
      usage: response.usage && { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens },
    };
  }

  async *streamText(instructions: string, messages: ChatMessage[], signal?: AbortSignal): AsyncIterable<StreamEvent> {
    const stream = await this.client.responses.create(
      { model: this.model, instructions, input: messages, stream: true },
      { signal },
    );
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') yield { type: 'delta', text: event.delta };
      else if (event.type === 'response.completed') {
        const u = event.response.usage;
        yield {
          type: 'done', provider: this.name, model: event.response.model,
          usage: u && { inputTokens: u.input_tokens, outputTokens: u.output_tokens },
        };
      } else if (event.type === 'response.failed' || event.type === 'error') {
        yield { type: 'error', message: 'The model provider failed to complete the response.' };
      }
    }
  }
}
