import type { Pool } from 'pg';
import type { Who } from '../tools/who.js';

export interface UsageLine { name: string; calls: number; usd: number; unknown: number; failed: number; seconds: number | null }
export interface UsageReport { days: number; total: number; byFeature: UsageLine[]; byCustomer: UsageLine[]; helpful: { yes: number; no: number }; drafts: { replies: number; fromDraft: number } }

const LINE = `count(*)::int as calls, coalesce(sum(coalesce(cost_usd, reserved_usd)), 0)::float as usd, (count(*) filter (where status in ('unknown', 'reserved')))::int as unknown,
  (count(*) filter (where status = 'failed'))::int as failed, (percentile_cont(0.5) within group (order by ms) / 1000)::float as seconds`;

/** Money, speed and usefulness of the last seven days. A call without a bill counts with its reserved amount, so the sum is never too small. */
export async function usageReport(pool: Pool, who: Who, days = 7): Promise<UsageReport> {
  if (!who.can.has('usage:read')) throw new Error('forbidden');
  const since = 'at > now() - make_interval(days => $1)';
  const [f, c, h, d] = await Promise.all([
    pool.query<UsageLine>(`select feature as name, ${LINE} from usage_events where ${since} group by feature order by usd desc`, [days]),
    pool.query<UsageLine>(`select coalesce(k.name, u.customer_id) as name, ${LINE} from usage_events u left join customers k on k.id = u.customer_id where ${since} group by 1 order by usd desc limit 20`, [days]),
    pool.query<{ yes: number; no: number }>(`select (count(*) filter (where helpful))::int as yes, (count(*) filter (where not helpful))::int as no from messages where ${since}`, [days]),
    pool.query<{ replies: number; fromDraft: number }>(`select count(*)::int as replies, (count(*) filter (where used_draft))::int as "fromDraft" from ticket_replies where from_team and ${since}`, [days]),
  ]);
  return { days, total: f.rows.reduce((n, r) => n + r.usd, 0), byFeature: f.rows, byCustomer: c.rows, helpful: h.rows[0]!, drafts: d.rows[0]! };
}
