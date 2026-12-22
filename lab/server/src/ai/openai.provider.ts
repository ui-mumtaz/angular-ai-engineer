import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { z } from 'zod';
import type { AiProvider, ChatMessage, ClientOptions, Finish, StreamEvent, StructuredRequest, StructuredResult, TextRequest, TextResult } from './contract.js';
import { ProviderError, toProviderError } from './provider-error.js';

const finishOf = (r: { status?: string | null; incomplete_details?: { reason?: string } | null }): Finish =>
  r.status !== 'incomplete' ? 'complete' : r.incomplete_details?.reason === 'content_filter' ? 'blocked' : 'length';

/** Responses are stored by the provider unless we say no. We don't read them back, so customer text is not stored for retrieval. */
const STORE = false;

/** Primary provider: OpenAI Responses API. */
export class OpenAiProvider implements AiProvider {
  readonly name = 'openai' as const;
  private readonly client: OpenAI;

  constructor(readonly model: string, apiKey: string, o: ClientOptions = {}) {
    this.client = new OpenAI({ apiKey, timeout: o.timeoutMs ?? 30_000, maxRetries: o.maxRetries ?? 2, fetch: o.fetch });
  }

  async generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult> {
    try {
      const r = await this.client.responses.create(
        { model: this.model, instructions: req.instructions, input: req.input, max_output_tokens: req.maxOutputTokens, store: STORE },
        { signal },
      );
      if (r.status === 'failed') throw new ProviderError('unavailable', this.name, undefined, r._request_id ?? undefined);
      return {
        text: r.output_text, finish: finishOf(r), provider: this.name, model: r.model,
        usage: r.usage && { inputTokens: r.usage.input_tokens, outputTokens: r.usage.output_tokens },
        providerRequestId: r._request_id ?? undefined,
      };
    } catch (err) { throw toProviderError(err, this.name); }
  }

  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<StructuredResult<z.infer<S>>> {
    const response = await this.client.responses.parse({
      model: this.model,
      instructions: req.instructions,
      input: req.input,
      store: STORE,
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
      { model: this.model, instructions, input: messages, stream: true, store: STORE },
      { signal },
    );
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') yield { type: 'delta', text: event.delta };
      else if (event.type === 'response.completed' || event.type === 'response.incomplete') {
        const u = event.response.usage;
        yield {
          type: 'done', provider: this.name, model: event.response.model, finish: finishOf(event.response),
          usage: u && { inputTokens: u.input_tokens, outputTokens: u.output_tokens },
        };
      } else if (event.type === 'response.failed' || event.type === 'error') {
        yield { type: 'error', message: 'The model provider failed to complete the response.' };
      }
    }
  }
}
