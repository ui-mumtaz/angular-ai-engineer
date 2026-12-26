import { Router } from 'express';
import { logEvent } from './log.js';

export type Checks = Record<string, () => Promise<unknown>>;

/**
 * Two questions that sound the same. "Are you alive?" must not depend on anything else: a no means restart me.
 * "Can you work?" looks at what we can't work without: a no means send nobody to me, but let me live.
 */
export class Health {
  stopping = false;
  constructor(private readonly checks: Checks = {}, private readonly timeoutMs = 1_000) {}

  async ready(): Promise<{ ok: boolean; checks: Record<string, 'ok' | 'failed'> }> {
    const list = await Promise.all(Object.entries(this.checks).map(async ([name, run]) => {
      let timer: NodeJS.Timeout | undefined;
      try {
        await Promise.race([run(), new Promise((_ok, no) => { timer = setTimeout(() => no(new Error('timeout')), this.timeoutMs); })]);
        return [name, 'ok'] as const;
      } catch { logEvent('warn', 'not_ready', { check: name }); return [name, 'failed'] as const; } finally { clearTimeout(timer); } // the reason can contain an address, so only the name goes out
    }));
    return { ok: !this.stopping && list.every(([, s]) => s === 'ok'), checks: Object.fromEntries(list) };
  }

  routes(): Router {
    return Router()
      .get('/livez', (_req, res) => { res.json({ ok: true }); })
      .get('/readyz', async (_req, res) => { const r = await this.ready(); res.status(r.ok ? 200 : 503).json(r); });
  }
}
