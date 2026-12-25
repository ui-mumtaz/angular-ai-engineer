import OpenAI from 'openai';
import { zodResponsesFunction, zodTextFormat } from 'openai/helpers/zod';
import type { z } from 'zod';
import type { AiProvider, ClientOptions, Finish, ModelEvent, StreamRequest, StructuredRequest, StructuredResult, TextRequest, TextResult, ToolProvider, ToolTurn, ToolTurnRequest } from './contract.js';
import { openAiInput } from './media.js';
import { ProviderError, toProviderError } from './provider-error.js';
import { readStructured } from './structured.js';

type Ended = Pick<OpenAI.Responses.Response, 'status' | 'incomplete_details' | 'output'>;
const refused = (r: Ended) => (r.output ?? []).some((o) => o.type === 'message' && o.content.some((c) => c.type === 'refusal'));
/** Only `completed` means complete. A status or reason we don't know is `unknown`, never a finished answer. */
const finishOf = (r: Ended): Finish => {
  if (refused(r)) return 'blocked';
  if (r.status === 'completed') return 'complete';
  const why = r.incomplete_details?.reason;
  return why === 'max_output_tokens' ? 'length' : why === 'content_filter' ? 'blocked' : 'unknown';
};

/** Responses are stored by the provider unless we say no. We don't read them back, so customer text is not stored for retrieval. */
const STORE = false;

/** Primary provider: OpenAI Responses API. */
export class OpenAiProvider implements AiProvider, ToolProvider {
  readonly name = 'openai' as const;
  private readonly client: OpenAI;

  constructor(readonly model: string, apiKey: string, o: ClientOptions = {}) {
    this.client = new OpenAI({ apiKey, timeout: o.timeoutMs ?? 30_000, maxRetries: o.maxRetries ?? 2, fetch: o.fetch });
  }

  generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult> { return this.send(req, signal); }

  async generateStructured<S extends z.ZodType>(req: StructuredRequest<S>, signal?: AbortSignal): Promise<StructuredResult<z.infer<S>>> {
    return readStructured(req.schema, await this.send(req, signal, zodTextFormat(req.schema, req.schemaName)));
  }

  private async send(req: TextRequest, signal?: AbortSignal, format?: OpenAI.Responses.ResponseFormatTextConfig): Promise<TextResult> {
    try {
      const r = await this.client.responses.create(
        { model: this.model, instructions: req.instructions, input: openAiInput(req), max_output_tokens: req.maxOutputTokens, store: STORE, text: format && { format } },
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

  /** One model call that may end with text, or with a wish to call tools. */
  async toolTurn(req: ToolTurnRequest, signal?: AbortSignal): Promise<ToolTurn> {
    try {
      const r = await this.client.responses.create({
        model: this.model, instructions: req.instructions, max_output_tokens: req.maxOutputTokens, store: STORE,
        tools: req.tools.map((t) => zodResponsesFunction({ name: t.name, description: t.description, parameters: t.input })),
        tool_choice: req.mayCall ? 'auto' : 'none',
        input: [
          ...req.messages,
          ...req.steps.flatMap((s) => [
            ...(s.items as OpenAI.Responses.ResponseInputItem[]),
            ...s.results.map((x) => ({ type: 'function_call_output' as const, call_id: x.id, output: x.output })),
          ]),
        ],
        include: ['reasoning.encrypted_content'], // nothing is stored there, so the model's reasoning has to travel with us
      }, { signal });
      if (r.status === 'failed') throw new ProviderError('unavailable', this.name, undefined, r._request_id ?? undefined);
      return {
        text: r.output_text, finish: finishOf(r), provider: this.name, model: r.model, items: r.output,
        calls: r.output.flatMap((o) => (o.type === 'function_call' ? [{ id: o.call_id, name: o.name, arguments: o.arguments }] : [])),
        usage: r.usage && { inputTokens: r.usage.input_tokens, outputTokens: r.usage.output_tokens },
        providerRequestId: r._request_id ?? undefined,
      };
    } catch (err) { throw toProviderError(err, this.name); }
  }

  async *streamText(req: StreamRequest, signal?: AbortSignal): AsyncIterable<ModelEvent> {
    try {
      const { data: stream, request_id } = await this.client.responses.create(
        { model: this.model, instructions: req.instructions, input: req.messages, max_output_tokens: req.maxOutputTokens, stream: true, store: STORE },
        { signal },
      ).withResponse();
      for await (const event of stream) {
        if (event.type === 'response.output_text.delta') yield { type: 'delta', text: event.delta };
        else if (event.type === 'response.completed' || event.type === 'response.incomplete') {
          const r = event.response;
          yield {
            type: 'done', provider: this.name, model: r.model, finish: finishOf(r),
            usage: r.usage && { inputTokens: r.usage.input_tokens, outputTokens: r.usage.output_tokens },
            providerRequestId: request_id ?? undefined,
          };
          return;
        } else if (event.type === 'response.failed' || event.type === 'error') break;
      }
      // No final event: the provider failed, the connection dropped, or we aborted. The SDK ends the loop quietly.
      throw new ProviderError(signal?.aborted ? 'aborted' : 'unavailable', this.name, undefined, request_id ?? undefined);
    } catch (err) { throw toProviderError(err, this.name); }
  }
}
