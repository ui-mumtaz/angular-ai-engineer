import type { z } from 'zod';

/** Application-level contract. Angular never sees provider-specific formats. */
export type ProviderName = 'openai' | 'claude' | 'claude-mock';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * What a provider's stream yields: pieces of text, then exactly one `done`.
 * A failure is always a thrown ProviderError, also when the connection just ends without a `done`.
 */
export type ModelEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; provider: ProviderName; model: string; finish: Finish; usage?: Usage; providerRequestId?: string };

/**
 * Why the model stopped: it finished, it ran out of output tokens, or the provider refused or filtered it.
 * `unknown`: the provider gave a reason we don't handle. Never treat it as a finished answer.
 */
export type Finish = 'complete' | 'length' | 'blocked' | 'unknown';

export interface TextRequest {
  instructions: string;
  input: string;
  /** Safety cap for everything the model generates, including reasoning. */
  maxOutputTokens: number;
}

export interface StreamRequest extends Omit<TextRequest, 'input'> {
  messages: ChatMessage[];
}

export interface TextResult {
  text: string;
  finish: Finish;
  provider: ProviderName;
  model: string;
  usage?: Usage;
  /** The provider's own id for this call: quote it when you contact their support. */
  providerRequestId?: string;
}

/** Test seam: adapters accept a fake `fetch`, so the real SDK code runs without a network. */
export interface ClientOptions {
  fetch?: typeof fetch;
  maxRetries?: number;
  timeoutMs?: number;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface StructuredRequest<S extends z.ZodType> extends TextRequest {
  schema: S;
  schemaName: string;
}

/** Only `data` that passed our own schema gets this far. */
export interface StructuredResult<T> extends Omit<TextResult, 'text' | 'finish'> {
  data: T;
}

export interface AiProvider {
  readonly name: ProviderName;
  readonly model: string;
  generateText(req: TextRequest, signal?: AbortSignal): Promise<TextResult>;
  generateStructured<S extends z.ZodType>(req: StructuredRequest<S>, signal?: AbortSignal): Promise<StructuredResult<z.infer<S>>>;
  streamText(req: StreamRequest, signal?: AbortSignal): AsyncIterable<ModelEvent>;
}
