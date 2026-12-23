import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';
import type { AiProvider, ChatMessage, ClientOptions, Finish, StreamEvent, StructuredRequest, StructuredResult, TextRequest, TextResult } from './contract.js';
import { toProviderError } from './provider-error.js';
import { readStructured } from './structured.js';

/** Every reason is written down. If a new SDK version adds one, this stops compiling until we decide what it means. */
const FINISH: Record<Anthropic.StopReason, Finish> = {
  end_turn: 'complete',
  stop_sequence: 'complete',
  max_tokens: 'length',
  model_context_window_exceeded: 'length',
  refusal: 'blocked',
  pause_turn: 'unknown', // server tools: we send none yet
  tool_use: 'unknown', // a tool call, not an answer: handled when we add tools
};
/** The API can be newer than our types, so an unlisted reason is `unknown`, never `complete`. */
const finishOf = (stop: Anthropic.StopReason | null): Finish => (stop && FINISH[stop]) ?? 'unknown';

/** Secondary provider: Anthropic Messages API, behind the same contract. */
export class ClaudeProvider implements AiProvider {
  readonly name = 'claude' as const;
  private readonly client: Anthropic;

  constructor(readonly model: string, apiKey: string, o: ClientOptions = {}) {
    this.client = new Anthropic({ apiKey, timeout: o.timeoutMs ?? 30_000, maxRetries: o.maxRetries ?? 2, fetch: o.fetch });
  }

  generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult> { return this.send(req, signal); }

  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>, signal?: AbortSignal): Promise<StructuredResult<z.infer<S>>> {
    return readStructured(req.schema, await this.send(req, signal, zodOutputFormat(req.schema)));
  }

  private async send(req: TextRequest, signal?: AbortSignal, format?: Anthropic.JSONOutputFormat): Promise<TextResult> {
    try {
      const m = await this.client.messages.create(
        { model: this.model, max_tokens: req.maxOutputTokens, system: req.instructions, messages: [{ role: 'user', content: req.input }],
          ...(format && { output_config: { format: { type: format.type, schema: format.schema } } }) },
        { signal },
      );
      return {
        // Claude answers with a list of content blocks; keep the text ones.
        text: m.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join(''),
        finish: finishOf(m.stop_reason), provider: this.name, model: m.model,
        usage: { inputTokens: m.usage.input_tokens, outputTokens: m.usage.output_tokens },
        providerRequestId: m._request_id ?? undefined,
      };
    } catch (err) { throw toProviderError(err, this.name); }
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
      type: 'done', provider: this.name, model: final.model, finish: finishOf(final.stop_reason),
      usage: { inputTokens: final.usage.input_tokens, outputTokens: final.usage.output_tokens },
    };
  }
}
