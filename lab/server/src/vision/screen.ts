import { z } from 'zod';
import type { AiProvider, Media, Usage } from '../ai/contract.js';
import { renderPrompt } from '../prompts/registry.js';
import { findError, type KnownError } from './error-codes.js';

/** What the model may report. There is no category, no priority and no advice in here: those are decisions, and it only reads. */
export const ScreenReading = z.object({
  kind: z.enum(['error_screen', 'other_screen', 'not_a_screen']),
  readable: z.enum(['clear', 'partly', 'no']),
  errorCode: z.string().max(20).nullable(),
  errorMessage: z.string().max(300).nullable(),
  page: z.string().max(80).nullable(),
  orderId: z.string().max(40).nullable(),
  privateData: z.array(z.enum(['person_name', 'email', 'phone', 'address', 'payment_card', 'password_or_key'])).max(6),
});
export type ScreenReading = z.infer<typeof ScreenReading>;

/** `sure: false` means: a person has to compare this value with the picture. */
export interface Fact { value: string; sure: boolean; why?: 'unknown_code' | 'message_does_not_fit' | 'picture_unclear' }

export interface Draft {
  /** `ask_again`: we need a better picture. `no_error`: there is nothing to report in it. */
  outcome: 'draft' | 'ask_again' | 'no_error';
  message: string;
  code?: Fact;
  errorMessage?: string;
  page?: string;
  orderId?: string;
  category: KnownError['category'] | 'other';
  priority: KnownError['priority'];
  help?: string;
  privateData: ScreenReading['privateData'];
}

const SHARPER = "We can't read this picture. Please send a sharper one, or type the message.";
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The schema checks the shape. Here, we compare the reading with things that we know ourselves. */
export async function checkReading(r: ScreenReading, ownsOrder: (id: string) => Promise<boolean>): Promise<Draft> {
  const empty = { category: 'other', priority: 'low', privateData: r.privateData } as const;
  if (r.kind === 'not_a_screen') return { ...empty, outcome: 'no_error', message: "This doesn't look like a screenshot. Please send a picture of the error message." };
  if (r.readable === 'no') return { ...empty, outcome: 'ask_again', message: SHARPER };
  // A blurred error without readable text is not "no error": the first version told such a customer that everything is fine.
  if (r.readable === 'partly' && !r.errorCode && !r.errorMessage) return { ...empty, outcome: 'ask_again', message: SHARPER };
  if (r.kind === 'other_screen' || (!r.errorCode && !r.errorMessage)) return { ...empty, outcome: 'no_error', message: "We don't see an error message in this picture. Please describe what went wrong." };

  const known = r.errorCode ? findError(r.errorCode) : undefined;
  // Two signs on the same screen: a code that was read wrong rarely fits the sentence next to it.
  const fits = !!known && !!r.errorMessage && plain(r.errorMessage).includes(plain(known.text));
  const why = !known ? 'unknown_code' : !fits ? 'message_does_not_fit' : r.readable !== 'clear' ? 'picture_unclear' : undefined;
  const trusted = why ? undefined : known;
  const order = r.orderId && /^ORD-\d{4}$/.test(r.orderId) && (await ownsOrder(r.orderId)) ? r.orderId : undefined;
  return {
    outcome: 'draft', message: trusted ? 'Please check the values, and send the ticket.' : !r.errorCode ? "We couldn't read an error code. If you see one, please type it." : 'Please compare the values with your picture before you send the ticket.',
    ...(r.errorCode && { code: { value: r.errorCode, sure: !why, ...(why && { why }) } }),
    ...(r.errorMessage && { errorMessage: r.errorMessage }), ...(r.page && { page: r.page }), ...(order && { orderId: order }),
    category: trusted?.category ?? 'bug', priority: trusted?.priority ?? 'medium', ...(trusted && { help: trusted.help }), privateData: r.privateData,
  };
}

export async function readScreen(provider: AiProvider, picture: Media, note = '', signal = AbortSignal.timeout(45_000)): Promise<{ reading: ScreenReading; usage?: Usage; prompt: string }> {
  const prompt = renderPrompt('screen-reading', 1, { note });
  const { data, usage } = await provider.generateStructured({
    instructions: prompt.instructions, input: prompt.input, media: [picture], schema: ScreenReading, schemaName: 'screen_reading', maxOutputTokens: 1_500,
  }, signal);
  return { reading: data, usage, prompt: prompt.ref };
}
