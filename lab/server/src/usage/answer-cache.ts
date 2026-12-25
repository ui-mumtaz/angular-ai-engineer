import { createHash } from 'node:crypto';

/** Everything that can change the answer. Forget one part, and somebody gets the wrong answer very quickly. */
export interface CacheKey {
  /** `everyone` only if nothing about a customer was used for the answer. */
  scope: 'everyone' | { customerId: string };
  prompt: string;
  model: string;
  /** Changes with every new version of our documents. */
  knowledge: string;
  question: string;
}
const same = (q: string) => q.normalize('NFKC').trim().replace(/\s+/g, ' ').replace(/[?!.\s]+$/, '').toLowerCase();
export const cacheKey = (k: CacheKey) => createHash('sha256').update(JSON.stringify([k.scope === 'everyone' ? null : k.scope.customerId, k.prompt, k.model, k.knowledge, same(k.question)])).digest('hex');

/** Complete answers, for a while. Ten people with the same question at the same moment pay for one call. */
export class AnswerCache<T> {
  readonly stats = { hit: 0, shared: 0, miss: 0 };
  private readonly saved = new Map<string, { value: T; until: number }>();
  private readonly running = new Map<string, Promise<T>>();
  constructor(private readonly o: { ttlMs: number; max?: number; keep?: (value: T) => boolean; now?: () => number }) {}

  async get(key: CacheKey, make: () => Promise<T>): Promise<T> {
    const id = cacheKey(key), now = this.o.now ?? Date.now, found = this.saved.get(id);
    if (found && found.until > now()) { this.stats.hit++; return found.value; }
    const other = this.running.get(id);
    if (other) { this.stats.shared++; return other; }
    this.stats.miss++;
    const work = make();
    this.running.set(id, work);
    try {
      const value = await work;
      if (this.o.keep?.(value) ?? true) { // "I couldn't find that" can be wrong one minute later
        this.saved.delete(id); this.saved.set(id, { value, until: now() + this.o.ttlMs });
        if (this.saved.size > (this.o.max ?? 1_000)) this.saved.delete(this.saved.keys().next().value!); // the oldest one goes
      }
      return value;
    } finally { this.running.delete(id); } // an error is never saved
  }
}
