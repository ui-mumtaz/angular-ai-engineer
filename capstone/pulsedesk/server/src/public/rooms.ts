import { createHash, randomBytes } from 'node:crypto';
import pg from 'pg';
import type { FullProvider } from '../ai/desk-ai.js';
import { inTransaction, migrate } from '../db/db.js';
import { createDesk } from '../desk.js';
import { PUBLIC } from '../rag/access.js';
import type { Embedder } from '../rag/embed.js';
import { ingest } from '../rag/ingest.js';
import { PgIndex } from '../rag/pg-index.js';
import { logEvent } from '../telemetry/log.js';
import { Health } from '../telemetry/health.js';
import { UsageLedger } from '../usage/ledger.js';
import { MeteredEmbedder } from '../usage/metered.embedder.js';
import { MeteredProvider } from '../usage/metered.provider.js';
import { CUSTOMERS, ORDERS, PEOPLE } from './demo-data.js';

export interface RoomOptions {
  databaseUrl: string;
  models: readonly FullProvider[];
  embedder: Embedder;
  publicUrl: string;
  /** For all visitors together, in one day. The number that protects the bill. */
  totalUsd: number;
  /** For one invented company of one visitor. So one visitor can use at most three times this. */
  companyUsd: number;
  maxRooms?: number;
  idleHours?: number;
  maxHours?: number;
  now?: () => number;
}
type Desk = Awaited<ReturnType<typeof createDesk>>;
export interface Room { name: string; desk: Desk; pool: pg.Pool; usedAt: number; changes: number }

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
/** The name goes into SQL as a name and not as a value, so nothing but our own pattern is allowed. */
const checked = (name: string) => { if (!/^room_[0-9a-f]{16}$/.test(name)) throw new Error('This is not the name of a room'); return name; };
const quiet = (pool: pg.Pool) => pool.on('error', () => logEvent('warn', 'database_connection_lost'));

/**
 * The public demo. Every visitor gets the whole application with an own set of tables, in an own schema of the database.
 * Dana may see every customer, and that is right inside of one company. With strangers from the internet, her desk must not contain the texts of other visitors.
 * So we don't add a filter to every query: a visitor's copy simply has no other data in it.
 */
export class Rooms {
  /** The shared part: the help pages with their vectors (paid once), the list of rooms, and the bill for everybody. */
  private readonly shared: pg.Pool;
  private readonly open = new Map<string, Promise<Room>>();
  private readonly models: FullProvider[];
  private readonly embedder: Embedder;
  constructor(private readonly o: RoomOptions) {
    if (/-pooler\./.test(new URL(o.databaseUrl).hostname)) throw new Error('DATABASE_URL: use the direct address, without "-pooler". A pooler forgets which room a connection belongs to.');
    this.shared = quiet(new pg.Pool({ connectionString: o.databaseUrl, max: 3, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 10_000 }));
    const everybody = new UsageLedger(this.shared, () => o.totalUsd);
    this.models = o.models.map((m) => new MeteredProvider(m, everybody, { customerId: 'public', feature: 'visitors' }));
    this.embedder = new MeteredEmbedder(o.embedder, everybody, 'public');
  }
  private get now() { return (this.o.now ?? Date.now)(); }

  async prepare(): Promise<void> {
    await migrate(this.shared);
    // On our own computer we are the superuser. At a provider we aren't, and since PostgreSQL 16 whoever creates a role may not use it without this line.
    await this.shared.query('grant pulsedesk_app, pulsedesk_staff to current_user');
    await this.shared.query(`create table if not exists public.rooms (name text primary key, token_hash text not null unique, created_at timestamptz not null, used_at timestamptz not null)`);
    const index = new PgIndex(this.shared, this.o.embedder); // our own cost at the start, and only for changed pages. It must not take the budget of the visitors
    const pages = Map.groupBy(await ingest(), (p) => p.file);
    for (const [file, passages] of pages) await index.save(file, passages, PUBLIC);
    await index.removeOthers([...pages.keys()]);
    logEvent('info', 'rooms_ready');
    await this.cleanUp();
  }

  /** The first call to a model needs much longer than the next ones, on a tenth of a processor core even half a minute. So we make it, and not our first visitor. It's on the bill of everybody, like every other call. */
  async warmUp(): Promise<void> {
    await Promise.all([
      this.embedder.embed(['refund']),
      this.models[0]!.toolTurn({ instructions: 'Answer with one word.', messages: [{ role: 'user', content: 'Hello' }], steps: [], tools: [], mayCall: false, maxOutputTokens: 200 }),
    ]).catch((e: Error) => logEvent('warn', 'warm_up_failed', { error: e.name }));
    logEvent('info', 'warm');
  }

  /** A new room, with a random key that only this browser gets. In our table is only the hash. */
  async create(): Promise<{ token: string; room: Room } | 'full'> {
    const token = randomBytes(32).toString('base64url'), name = checked(`room_${randomBytes(8).toString('hex')}`), at = new Date(this.now);
    const free = await inTransaction(this.shared, async (c) => {
      await c.query('select pg_advisory_xact_lock(34035)'); // two visitors must not both take the last room
      const { rows: [r] } = await c.query<{ n: number }>('select count(*)::int as n from public.rooms');
      if (r!.n >= (this.o.maxRooms ?? 30)) return false;
      await c.query('insert into public.rooms (name, token_hash, created_at, used_at) values ($1, $2, $3, $3)', [name, hash(token), at]);
      return true;
    });
    if (!free) return 'full';
    const pool = this.connect(name);
    try { await this.furnish(name, pool); } catch (err) { await pool.end().catch(() => {}); await this.remove(name).catch(() => {}); throw err; }
    const room = this.start(name, pool);
    this.open.set(name, room);
    return { token, room: await room };
  }

  /** The key is only good for its own room, and only until the room is too old. */
  async find(token: string): Promise<Room | undefined> {
    const now = new Date(this.now), [idle, max] = this.limits();
    const row = (await this.shared.query<{ name: string }>('update public.rooms set used_at = $2 where token_hash = $1 and used_at > $3 and created_at > $4 returning name', [hash(token), now, idle, max])).rows[0];
    if (!row) return undefined;
    let p = this.open.get(row.name);
    if (!p) { // our server slept, and the room is still in the database
      p = this.start(row.name, this.connect(checked(row.name)));
      this.open.set(row.name, p);
    }
    const room = await p; room.usedAt = this.now;
    return room;
  }

  async remove(name: string): Promise<void> {
    await this.close(name);
    await this.shared.query(`drop schema if exists ${checked(name)} cascade`);
    await this.shared.query('delete from public.rooms where name = $1', [name]); // last: if we crash before it, the next cleaning finds the room again
  }

  /** Every minute: old rooms go away with everything in them. Rooms that nobody uses right now give their connections back. */
  async cleanUp(): Promise<void> {
    const old = await this.shared.query<{ name: string }>('select name from public.rooms where used_at <= $1 or created_at <= $2', this.limits());
    for (const { name } of old.rows) await this.remove(name).catch((e: Error) => logEvent('error', 'room_not_removed', { error: e.name }));
    for (const [name, p] of this.open) {
      const room = await p.catch(() => undefined);
      if (!room || this.now - room.usedAt > 10 * 60_000) await this.close(name);
      else room.desk.later(room.desk.cleanUp);
    }
  }
  /** Nobody is here: then the timer must not wake up a database that is asleep. */
  get busy() { return this.open.size > 0; }
  async stop(): Promise<void> { await Promise.all([...this.open.keys()].map((n) => this.close(n))); await this.shared.end(); }
  async left(): Promise<number> { // for the start page: how much of today's total is still there
    const { rows: [r] } = await this.shared.query<{ used: string }>(`select coalesce(sum(coalesce(cost_usd, reserved_usd)), 0) as used from usage_events where customer_id = 'public' and at >= date_trunc('day', now(), 'UTC')`);
    return Math.max(0, this.o.totalUsd - Number(r!.used));
  }

  private limits(): [Date, Date] { return [new Date(this.now - (this.o.idleHours ?? 2) * 3_600_000), new Date(this.now - (this.o.maxHours ?? 24) * 3_600_000)]; }
  /** Every connection of this pool looks into the room first. `public` is behind it only for the vectors, which belong to the whole database. */
  private connect(name: string): pg.Pool {
    return quiet(new pg.Pool({ connectionString: this.o.databaseUrl, max: 3, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 5_000, onConnect: async (c: pg.ClientBase) => { await c.query(`set search_path to ${checked(name)}, public`); } } as pg.PoolConfig));
  }
  private async furnish(name: string, pool: pg.Pool): Promise<void> {
    await this.shared.query(`create schema ${checked(name)}`);
    await migrate(pool); // the same files as always, so a room can never look different from the real application
    await inTransaction(pool, async (c) => {
      await c.query(`grant usage on schema ${name} to pulsedesk_app, pulsedesk_staff`);
      for (const x of CUSTOMERS) await c.query('insert into customers (id, name) values ($1, $2)', [x.id, x.name]);
      for (const p of PEOPLE) await c.query("insert into users (id, customer_id, email, name, password_hash, can) values ($1, $2, $3, $4, 'none', $5)", [p.id, p.customerId, `${p.id}@demo.invalid`, p.name, p.can]);
      for (const o of ORDERS) await c.query('insert into orders (id, customer_id, item, status, total_cents, ordered_on) values ($1, $2, $3, $4, $5, current_date - $6::int)', [o.id, o.customerId, o.item, o.status, o.cents, o.daysAgo]);
      await c.query('insert into documents select * from public.documents');
      await c.query('insert into passages (id, file, position, title, section, body, meta, model, embedding) select id, file, position, title, section, body, meta, model, embedding from public.passages');
    });
  }
  private async start(name: string, pool: pg.Pool): Promise<Room> {
    const desk = await createDesk({ pool, models: this.models, embedder: this.embedder, publicUrl: this.o.publicUrl, dailyUsd: () => this.o.companyUsd, health: new Health() });
    return { name, desk, pool, usedAt: this.now, changes: 0 };
  }
  private async close(name: string): Promise<void> {
    const p = this.open.get(name);
    if (!p) return;
    this.open.delete(name);
    const room = await p.catch(() => undefined);
    if (!room) return;
    await room.desk.idle(); await room.desk.close(); await room.pool.end();
  }
}
