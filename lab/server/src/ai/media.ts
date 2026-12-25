import type Anthropic from '@anthropic-ai/sdk';
import type OpenAI from 'openai';
import type { Media, TextRequest } from './contract.js';

const base64 = (m: Media) => Buffer.from(m.data).toString('base64');

/** Without a picture, the request stays exactly as it was. The picture comes first, and then our question about it. */
export function openAiInput({ input, media }: TextRequest): string | OpenAI.Responses.ResponseInput {
  if (!media?.length) return input;
  return [{ role: 'user', content: [
    ...media.map((m, i) => (m.type === 'application/pdf'
      ? { type: 'input_file' as const, filename: `document-${i + 1}.pdf`, file_data: `data:${m.type};base64,${base64(m)}`, detail: m.detail === 'low' ? 'low' as const : 'high' as const }
      : { type: 'input_image' as const, image_url: `data:${m.type};base64,${base64(m)}`, detail: m.detail ?? 'auto' as const })),
    { type: 'input_text', text: input },
  ] }];
}

/** Claude has no setting for the detail: the size of the picture decides. */
export function claudeInput({ input, media }: TextRequest): string | Anthropic.ContentBlockParam[] {
  if (!media?.length) return input;
  return [
    ...media.map((m): Anthropic.ContentBlockParam => (m.type === 'application/pdf'
      ? { type: 'document', source: { type: 'base64', media_type: m.type, data: base64(m) } }
      : { type: 'image', source: { type: 'base64', media_type: m.type, data: base64(m) } })),
    { type: 'text', text: input },
  ];
}
