import type { z } from 'zod';
import type { AiProvider, ModelEvent, StreamRequest, StructuredRequest, StructuredResult, TextRequest, TextResult } from './contract.js';
import { type ProviderError, canTryAnother, toProviderError } from './provider-error.js';

/** Two providers that look like one. Nothing above this class knows that a second provider exists. */
export class FallbackProvider implements AiProvider {
  constructor(
    private readonly first: AiProvider, private readonly second: AiProvider,
    private readonly onSwitch: (e: ProviderError, to: AiProvider) => void = () => {},
  ) {}

  get name() { return this.first.name; }
  get model() { return this.first.model; }

  generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult> {
    return this.run((p) => p.generateText(req, signal), signal);
  }

  generateStructured<S extends z.ZodType>(req: StructuredRequest<S>, signal?: AbortSignal): Promise<StructuredResult<z.infer<S>>> {
    return this.run((p) => p.generateStructured(req, signal), signal);
  }

  /** The second provider can only step in before the first word. After that, another model can't continue the sentence. */
  async *streamText(req: StreamRequest, signal?: AbortSignal): AsyncIterable<ModelEvent> {
    let started = false;
    try {
      for await (const event of this.first.streamText(req, signal)) { started = true; yield event; }
    } catch (err) {
      const e = toProviderError(err, this.first.name);
      if (started || !canTryAnother(e) || signal?.aborted) throw e;
      this.onSwitch(e, this.second);
      yield* this.second.streamText(req, signal);
    }
  }

  private async run<T>(call: (p: AiProvider) => Promise<T>, signal?: AbortSignal): Promise<T> {
    try {
      return await call(this.first);
    } catch (err) {
      const e = toProviderError(err, this.first.name);
      if (!canTryAnother(e) || signal?.aborted) throw e; // our mistake, or no time left
      this.onSwitch(e, this.second);
      return call(this.second); // once: there is no third try
    }
  }
}
