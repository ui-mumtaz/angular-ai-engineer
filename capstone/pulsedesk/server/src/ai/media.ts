import type Anthropic from '@anthropic-ai/sdk';
import type OpenAI from 'openai';
import type { Media, TextRequest } from './contract.js';

const base64 = (m: Media) => Buffer.from(m.data).toString('base64');

/**
 * Without a picture and without a stable part, the request stays exactly as it was. Otherwise: the stable part, the picture, and then our question.
 * The mark goes to the end of the stable part. Without it, OpenAI saves the text including the question, and nobody asks the same question again.
 */
export function openAiInput({ input, media = [], stable }: TextRequest): string | OpenAI.Responses.ResponseInput {
  if (!media.length && stable === undefined) return input;
  return [{ role: 'user', content: [
    ...(stable === undefined ? [] : [{ type: 'input_text' as const, text: stable, prompt_cache_breakpoint: { mode: 'explicit' as const } }]),
    ...media.map((m, i) => (m.type === 'application/pdf'
      ? { type: 'input_file' as const, filename: `document-${i + 1}.pdf`, file_data: `data:${m.type};base64,${base64(m)}`, detail: m.detail === 'low' ? 'low' as const : 'high' as const }
      : { type: 'input_image' as const, image_url: `data:${m.type};base64,${base64(m)}`, detail: m.detail ?? 'auto' as const })),
    { type: 'input_text', text: input },
  ] }];
}

/** Claude has no setting for the detail: the size of the picture decides. */
export function claudeInput({ input, media = [], stable }: TextRequest): string | Anthropic.ContentBlockParam[] {
  if (!media.length && stable === undefined) return input;
  return [
    ...(stable === undefined ? [] : [{ type: 'text' as const, text: stable, cache_control: { type: 'ephemeral' as const } }]),
    ...media.map((m): Anthropic.ContentBlockParam => (m.type === 'application/pdf'
      ? { type: 'document', source: { type: 'base64', media_type: m.type, data: base64(m) } }
      : { type: 'image', source: { type: 'base64', media_type: m.type, data: base64(m) } })),
    { type: 'text', text: input },
  ];
}
