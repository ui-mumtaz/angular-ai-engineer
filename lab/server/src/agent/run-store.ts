import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { inTransaction } from '../db/db.js';
import type { Who } from '../tools/who.js';
import { LIMITS, runAgent, type AgentProvider, type AgentSpec, type RunOptions } from './run-agent.js';
import { startState, transition, type AgentEvent, type AgentState, type StopReason } from './state.js';

/** Somebody else works on this run now. Stop at once, and don't write anything more. */
export class LostRun extends Error {}

export interface SavedRun { id: string; user_id: string; customer_id: string; instructions: string; goal: string; planned: boolean; tries: number }
export interface EarlierRun { at: Date; goal: string; stop: StopReason; answer: string; handover: string | null }

/** Runs and their steps in PostgreSQL. One object for each server process. */
export class PgRuns {
  readonly worker = randomUUID();
  /** Longer than a run may ever work. So a run whose time is over belongs to a process that is gone. */
  constructor(private readonly pool: Pool, private readonly leaseMs = LIMITS.ms + 30_000) {}

  async start(id: string, agent: string, provider: Pick<AgentProvider, 'name' | 'model'>, spec: AgentSpec, who: Who, goal: string): Promise<void> {
    await this.pool.query(`insert into agent_runs (id, agent, provider, model, user_id, customer_id, instructions, goal, planned, worker, lease_until)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now() + $11 * interval '1 ms')`,
    [id, agent, provider.name, provider.model, who.userId, who.customerId, spec.instructions, goal, !!spec.plan, this.worker, this.leaseMs]);
  }

  /** Writes step n and the summary together. It fails if this process lost the run in the meantime. */
  async append(id: string, n: number, event: AgentEvent, s: AgentState): Promise<void> {
    await inTransaction(this.pool, async (c) => {
      const mine = await c.query(`update agent_runs set input_tokens = $3, output_tokens = $4, ms = $5, handover = $6, status = $7, stop = $8, answer = $9, ended_at = case when $7 = 'done' then now() end
        where id = $1 and worker = $2 and status = 'running'`,
      [id, this.worker, s.usage.inputTokens, s.usage.outputTokens, s.ms, s.handover ?? null, s.phase === 'done' ? 'done' : 'running', s.stop ?? null, s.phase === 'done' ? s.text : null]);
      if (!mine.rowCount) throw new LostRun(id);
      await c.query('insert into agent_steps (run_id, n, type, event) values ($1, $2, $3, $4)', [id, n, event.type, JSON.stringify(event)]);
    });
  }

  /** Takes one run whose worker is gone. `skip locked`: two servers that look at the same moment get two different runs, or one gets nothing. */
  async claim(agent: string, provider: Pick<AgentProvider, 'name' | 'model'>): Promise<SavedRun | undefined> {
    const { rows } = await this.pool.query<SavedRun>(`update agent_runs set worker = $1, tries = tries + 1, lease_until = now() + $2 * interval '1 ms'
      where id = (select id from agent_runs where status = 'running' and lease_until < now() and agent = $3 and provider = $4 and model = $5 order by created_at limit 1 for update skip locked)
      returning id, user_id, customer_id, instructions, goal, planned, tries`, [this.worker, this.leaseMs, agent, provider.name, provider.model]);
    return rows[0];
  }

  /** The state isn't saved anywhere. We play the steps again, and get exactly the same one. */
  async load(run: Pick<SavedRun, 'id' | 'goal' | 'planned'>): Promise<{ state: AgentState; steps: number }> {
    const { rows } = await this.pool.query<{ event: AgentEvent }>('select event from agent_steps where run_id = $1 order by n', [run.id]);
    return { state: rows.map((r) => r.event).reduce(transition, startState(run.goal, run.planned)), steps: rows.length };
  }

  /** Finished runs of exactly this user, newest first. */
  async earlier(who: Who, limit = 3): Promise<EarlierRun[]> {
    return (await this.pool.query<EarlierRun>(`select created_at as at, goal, stop, answer, handover from agent_runs
      where customer_id = $1 and user_id = $2 and status = 'done' order by created_at desc limit $3`, [who.customerId, who.userId, limit])).rows;
  }

  /** The steps contain what customers wrote and what our tools returned. Don't keep that forever. */
  async forget(days: number): Promise<number> {
    return (await this.pool.query("delete from agent_runs where status = 'done' and ended_at < now() - $1 * interval '1 day'", [days])).rowCount ?? 0;
  }
}

/** Works like `runAgent`, and writes down every step before the next one starts. */
export const savedRun = (runs: PgRuns, agent: string): typeof runAgent => async (provider, spec, who, goal, o = {}) => {
  const id = randomUUID();
  await runs.start(id, agent, provider, spec, who, goal);
  return drive(runs, id, 0, provider, spec, who, goal, o);
};
function drive(runs: PgRuns, id: string, n: number, provider: AgentProvider, spec: AgentSpec, who: Who, goal: string, o: RunOptions) {
  return runAgent(provider, spec, who, goal, { ...o, requestId: id, onEvent: async (event, state) => { await runs.append(id, n++, event, state); await o.onEvent?.(event, state); } });
}

/** Continues one run that lost its server. Call it when a server starts, and then every minute. */
export async function resumeOne(runs: PgRuns, agent: string, provider: AgentProvider, spec: AgentSpec, findUser: (id: string) => Who | undefined, o: RunOptions & { maxTries?: number } = {}): Promise<{ id: string; who?: Who; state: AgentState } | undefined> {
  const run = await runs.claim(agent, provider);
  if (!run) return undefined;
  const { state, steps } = await runs.load(run);
  const end = async (stop: StopReason, who?: Who) => { const event: AgentEvent = { type: 'ended', stop, text: '' }, last = transition(state, event); await runs.append(run.id, steps, event, last); return { id: run.id, who, state: last }; };
  const who = findUser(run.user_id); // asked again: since the crash, this person may have lost a permission, or the account
  if (!who || who.customerId !== run.customer_id) return end('canceled');
  if (run.tries > (o.maxTries ?? 3)) return end('too_many_crashes', who); // maybe this run is the reason for the crashes
  return { id: run.id, who, state: await drive(runs, run.id, steps, provider, { ...spec, instructions: run.instructions }, who, run.goal, { ...o, from: state }) };
}
