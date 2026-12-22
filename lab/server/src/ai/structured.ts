import type { z } from 'zod';
import type { StructuredResult, TextResult } from './contract.js';
import { ProviderError } from './provider-error.js';

/** The one place where model text becomes typed data. Every provider goes through it, and nothing gets past it unchecked. */
export function readStructured<S extends z.ZodType>(schema: S, { text, finish, ...meta }: TextResult): StructuredResult<z.infer<S>> {
  const reject = (detail: string) => new ProviderError('bad_output', meta.provider, undefined, meta.providerRequestId, detail);
  if (finish !== 'complete') throw reject(`finish=${finish}`); // cut off or refused: don't even try to parse it
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw reject('not_json'); }
  const checked = schema.safeParse(raw);
  if (!checked.success) throw reject(checked.error.issues.map((i) => `${i.path.join('.') || '(root)'}:${i.code}`).join(','));
  return { data: checked.data, ...meta };
}
