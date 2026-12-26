import { createHash, randomBytes } from 'node:crypto';
import type { Pool } from 'pg';
import { PERMISSIONS, type Permission, type Who } from '../tools/who.js';
import { checkPassword, NOBODY } from './password.js';

export const IDLE_MINUTES = 30, MAX_HOURS = 8;
const KNOWN: ReadonlySet<string> = new Set(PERMISSIONS);
type Row = { id: string; customer_id: string; name: string; can: string[] };
/** A word in the database that our code doesn't know is no permission. */
const toWho = (u: Row): SignedIn => ({ userId: u.id, customerId: u.customer_id, name: u.name, can: new Set(u.can.filter((p): p is Permission => KNOWN.has(p))) });
export interface SignedIn extends Who { name: string }

/** The token is long and random, so a fast hash is enough here. A password is neither, so it needs the slow one. */
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** Wrong guesses for one account. In memory, for one server: with more servers, this is a table. */
export class Guesses {
  private readonly seen = new Map<string, { n: number; until: number }>();
  constructor(private readonly max = 5, private readonly ms = 15 * 60_000, private readonly now = Date.now) {}
  blocked(email: string) { const e = this.seen.get(email); return !!e && e.until > this.now() && e.n >= this.max; }
  /** Count before the slow check: 100 guesses at the same moment must not all get through. */
  add(email: string) {
    if (this.seen.size > 10_000) for (const [k, v] of this.seen) if (v.until <= this.now()) this.seen.delete(k);
    const e = this.seen.get(email);
    if (e && e.until > this.now()) e.n++; else this.seen.set(email, { n: 1, until: this.now() + this.ms });
  }
  clear(email: string) { this.seen.delete(email); }
}

export class Accounts {
  constructor(private readonly pool: Pool, private readonly guesses = new Guesses()) {}

  /** Always a new token. The answer never says which part was wrong. */
  async signIn(rawEmail: string, password: string): Promise<{ token: string } | 'wrong' | 'too_many'> {
    const email = rawEmail.trim().toLowerCase();
    if (this.guesses.blocked(email)) return 'too_many';
    this.guesses.add(email);
    const user = (await this.pool.query<{ id: string; password_hash: string }>('select id, password_hash from users where email = $1 and disabled_at is null', [email])).rows[0];
    const ok = await checkPassword(password, user?.password_hash ?? NOBODY); // both ways take the same time
    if (!user || !ok) return 'wrong';
    this.guesses.clear(email);
    return { token: await this.start(user.id) };
  }

  /** A session without a password. Only for our own code that already knows who this is: the sign-in above, and the public demo with its invented people. */
  async start(userId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.pool.query('delete from sessions where expires_at < now()');
    await this.pool.query('insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(hours => $3))', [hash(token), userId, MAX_HOURS]);
    return token;
  }

  /** Asks the database for every request, so a removed permission, a disabled user and a sign-out count at once. */
  async find(token: string): Promise<SignedIn | undefined> {
    const u = (await this.pool.query<Row>(
      `update sessions s set last_seen_at = now() from users u
        where s.token_hash = $1 and s.expires_at > now() and s.last_seen_at > now() - make_interval(mins => $2)
          and u.id = s.user_id and u.disabled_at is null
       returning u.id, u.customer_id, u.name, u.can`, [hash(token), IDLE_MINUTES])).rows[0];
    return u && toWho(u);
  }

  /** For work without a browser: MCP, and a run that goes on after a crash. The permissions are always the ones of now. */
  async byId(id: string): Promise<SignedIn | undefined> {
    const u = (await this.pool.query<Row>('select id, customer_id, name, can from users where id = $1 and disabled_at is null', [id])).rows[0];
    return u && toWho(u);
  }

  async signOut(token: string) { await this.pool.query('delete from sessions where token_hash = $1', [hash(token)]); }
  async signOutEverywhere(userId: string) { await this.pool.query('delete from sessions where user_id = $1', [userId]); }
}
