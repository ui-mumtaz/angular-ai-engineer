import type { z } from 'zod';

/** Application-level contract. Angular never sees provider-specific formats. */
export type ProviderName = 'openai' | 'claude' | 'claude-mock';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Normalized stream events, sent to the browser as SSE. */
export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; provider: ProviderName; model: string; usage?: Usage }
  | { type: 'error'; message: string };

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface StructuredRequest<S extends z.ZodType> {
  instructions: string;
  input: string;
  schema: S;
  schemaName: string;
}

export interface StructuredResult<T> {
  data: T;
  provider: ProviderName;
  model: string;
  usage?: Usage;
}

export interface AiProvider {
  readonly name: ProviderName;
  readonly model: string;
  generateStructured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<StructuredResult<z.infer<S>>>;
  streamText(instructions: string, messages: ChatMessage[], signal?: AbortSignal): AsyncIterable<StreamEvent>;
}
