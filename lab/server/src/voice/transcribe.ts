import OpenAI, { toFile } from 'openai';
import type { ClientOptions } from '../ai/contract.js';
import { toProviderError } from '../ai/provider-error.js';
import { checkAudio } from './audio-file.js';
import { writeCodes } from './spoken-codes.js';
import { VOICE_MODELS } from './models.js';

export interface Transcript { text: string; languages: string[]; providerRequestId?: string }

/** Audio in, text out. The rest of the application doesn't know which company listens. */
export interface Transcriber { transcribe(audio: Uint8Array, signal?: AbortSignal): Promise<Transcript> }

export interface Hints {
  /** Names and codes that customers really say. It's a hint, not a list of allowed words. */
  keywords?: string[];
  languages?: string[];
}

export class OpenAiTranscriber implements Transcriber {
  private readonly client: OpenAI;
  constructor(apiKey: string, private readonly hints: Hints = {}, private readonly model: string = VOICE_MODELS.transcribe.model, o: ClientOptions = {}) {
    this.client = new OpenAI({ apiKey, timeout: o.timeoutMs ?? 30_000, maxRetries: o.maxRetries ?? 2, fetch: o.fetch });
  }
  async transcribe(audio: Uint8Array, signal?: AbortSignal): Promise<Transcript> {
    const { name, type, data } = checkAudio(audio);
    try {
      const file = await toFile(data, name, { type });
      const { data: r, request_id } = await this.client.audio.transcriptions.create({ model: this.model, file, response_format: 'json', ...this.hints }, { signal }).withResponse();
      return { text: writeCodes(r.text.trim()), languages: (r.languages ?? []).map((l) => l.code), providerRequestId: request_id ?? undefined };
    } catch (err) { throw toProviderError(err, 'openai'); }
  }
}

/** The words that only exist in our product. Nobody else can know how they are written. */
export const VOICE_HINTS: Hints = { keywords: ['Zentrada Sync', 'Kivo Boards'] };
