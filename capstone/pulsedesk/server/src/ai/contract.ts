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

/** A picture or a PDF that travels with the text. Our own code checks it first: see `vision/image-file.ts`. */
export interface Media {
  type: 'image/png' | 'image/jpeg' | 'image/webp' | 'application/pdf';
  data: Uint8Array;
  /** How closely the model should look. Not every provider has this setting. */
  detail?: 'low' | 'high' | 'original';
}

export interface TextRequest {
  instructions: string;
  input: string;
  media?: readonly Media[];
  /** Text before `input` that is the same for many requests, for example our help pages. The provider may keep it for a while. */
  stable?: string;
  /** Safety cap for everything the model generates, including reasoning. */
  maxOutputTokens: number;
}

export interface StreamRequest extends Omit<TextRequest, 'input' | 'media' | 'stable'> {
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
  /** Everything that was sent, cached or not. */
  inputTokens: number;
  outputTokens: number;
  /** A part of `inputTokens`, much cheaper. */
  cachedInputTokens?: number;
  /** A part of `inputTokens`, a bit more expensive: saved for the next request. */
  cacheWriteTokens?: number;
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

/** What the model is told about one tool. The description is part of the prompt: it decides when the tool is used. */
export interface ToolSpec {
  name: string;
  description: string;
  input: z.ZodType;
}

/** The model asks for a call. `arguments` is still text from a model: nothing may use it before it was checked. */
export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface ToolResult {
  /** The id of the call that this result answers. */
  id: string;
  output: string;
  /** The call did not work. Not every provider has a field for it, so `output` has to say it too. */
  failed?: boolean;
}

/** One round: what the model sent (kept in the provider's own format, and sent back unchanged) and our results. */
export interface ToolStep {
  items: unknown[];
  results: ToolResult[];
  /** Who wrote `items`. Another provider can't read them, so the rest of this run has to stay there. */
  provider?: ProviderName;
}

export interface ToolTurnRequest extends StreamRequest {
  tools: readonly ToolSpec[];
  steps: ToolStep[];
  /** False: the model has to answer with what it has. */
  mayCall: boolean;
}

export interface ToolTurn extends TextResult {
  calls: ToolCall[];
  items: unknown[];
}

/** A provider that can ask for tools. It never runs one: that is our code. */
export interface ToolProvider {
  readonly name: ProviderName;
  readonly model: string;
  toolTurn(req: ToolTurnRequest, signal?: AbortSignal): Promise<ToolTurn>;
}
