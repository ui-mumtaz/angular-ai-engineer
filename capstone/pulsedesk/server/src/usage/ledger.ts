import type { Pool } from 'pg';
import type { ProviderName, Usage } from '../ai/contract.js';
import { costUsd } from '../ai/pricing.js';
import { ProviderError } from '../ai/provider-error.js';
import { inTransaction } from '../db/db.js';

/** For whom and for what. The customer comes from our session, never from the request body. */
export interface UsageContext { customerId: string; feature: string }
export interface CallResult { usage?: Usage; ms: number; firstTextMs?: number; providerRequestId?: string; error?: string }

/** Our own limit, not a problem of the provider: so no retry, and no second provider. */
export class BudgetError extends ProviderError {
  constructor(readonly customerId: string, readonly leftUsd: number, provider: ProviderName) { super('budget', provider); }
}

/** A price that we don't know must not break an answer that is already there. It's stored as null, and the report shows it. */
const price = (model: string, u: Usage): number | null => { try { return costUsd(model, u); } catch { return null; } };

export class UsageLedger {
  constructor(private readonly pool: Pool, private readonly dailyUsd: (customerId: string) => number) {}

  /**
   * Before the call: puts the highest possible price aside. The lock is for one customer, so two requests
   * can't both take the last cent. It's held for two small queries, never while we wait for a model.
   */
  async reserve(c: UsageContext, provider: ProviderName, model: string, maxUsd: number): Promise<string> {
    return inTransaction(this.pool, async (db) => {
      await db.query('select pg_advisory_xact_lock(32, hashtext($1))', [c.customerId]);
      const { rows: [r] } = await db.query<{ used: string }>(
        `select coalesce(sum(coalesce(cost_usd, reserved_usd)), 0) as used from usage_events
          where customer_id = $1 and at >= date_trunc('day', now(), 'UTC')`, [c.customerId]);
      const left = this.dailyUsd(c.customerId) - Number(r!.used);
      if (maxUsd > left) throw new BudgetError(c.customerId, left, provider);
      const { rows: [row] } = await db.query<{ id: string }>(
        'insert into usage_events (customer_id, feature, provider, model, reserved_usd) values ($1, $2, $3, $4, $5) returning id', [c.customerId, c.feature, provider, model, maxUsd]);
      return row!.id;
    });
  }

  /** After the call: the real price. No bill means that we keep the reserved amount: better a little too much than a hole. */
  async settle(id: string, model: string, r: CallResult): Promise<void> {
    const free = r.error !== undefined && ['auth', 'rate_limit', 'bad_request', 'breaker_open'].includes(r.error); // refused before any work was done, or never sent
    const cost = r.usage ? price(model, r.usage) : free ? 0 : null;
    const status = r.usage ? 'done' : free ? 'failed' : 'unknown';
    await this.pool.query(
      `update usage_events set status = $2, cost_usd = $3, input_tokens = $4, cached_tokens = $5, written_tokens = $6, output_tokens = $7,
              ms = $8, first_text_ms = $9, error = $10, provider_request_id = $11 where id = $1 and status = 'reserved'`,
      [id, status, cost, r.usage?.inputTokens, r.usage?.cachedInputTokens ?? 0, r.usage?.cacheWriteTokens ?? 0, r.usage?.outputTokens, r.ms, r.firstTextMs, r.error, r.providerRequestId]);
  }
}
