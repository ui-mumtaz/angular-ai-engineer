import type { Request, RequestHandler } from 'express';

/** A bucket with tokens: every request takes one, and time fills it up again. A short burst is fine, a script in a loop is not. */
export class RateLimit {
  private readonly buckets = new Map<string, { left: number; at: number }>();
  constructor(private readonly o: { burst: number; perMinute: number; now?: () => number }) {}

  /** Returns 0 if the request may run, or the seconds to wait. */
  take(key: string): number {
    const now = (this.o.now ?? Date.now)(), perMs = this.o.perMinute / 60_000, b = this.buckets.get(key);
    const left = b ? Math.min(this.o.burst, b.left + (now - b.at) * perMs) : this.o.burst;
    if (left < 1) return Math.max(1, Math.ceil((1 - left) / perMs / 1_000));
    if (!b && this.buckets.size >= 10_000) for (const [k, x] of this.buckets) if (x.left + (now - x.at) * perMs >= this.o.burst) this.buckets.delete(k); // full buckets carry no information
    this.buckets.set(key, { left: left - 1, at: now });
    return 0;
  }
}

/** In front of every route that costs money. In the memory of one server: with three servers, the real limit is three times higher. */
export const rateLimit = (limit: RateLimit, key: (req: Request) => string): RequestHandler => (req, res, next) => {
  const wait = limit.take(key(req));
  if (!wait) return next();
  res.setHeader('Retry-After', String(wait));
  res.status(429).json({ code: 'too_many', message: `Too many questions at once. Please try again in ${wait} seconds.`, retryable: true });
};
