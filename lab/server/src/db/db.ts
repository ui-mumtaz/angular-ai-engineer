import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

/** The default is the course database from compose.yaml. A real password belongs into the environment, never into the code. */
export const connect = (url = process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course') =>
  new pg.Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5_000 });

/** All or nothing. Every statement has to use the given client: another one from the pool is outside of the transaction. */
export async function inTransaction<T>(pool: pg.Pool, work: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  let broken: Error | undefined;
  try {
    await c.query('begin');
    const result = await work(c);
    await c.query('commit');
    return result;
  } catch (err) {
    await c.query('rollback').catch((e: Error) => { broken = e; });
    throw err;
  } finally { c.release(broken); } // a connection that can't roll back must not go back into the pool
}

/** Runs every new file once, in the order of its name. A file that was used is never edited: write the next one. */
export async function migrate(pool: pg.Pool, dir = new URL('../../db/migrations/', import.meta.url)): Promise<string[]> {
  return inTransaction(pool, async (c) => {
    await c.query('select pg_advisory_xact_lock(14015)'); // two servers may start at the same moment
    await c.query('create table if not exists migrations (name text primary key, at timestamptz not null default now())');
    const done = new Set((await c.query<{ name: string }>('select name from migrations')).rows.map((r) => r.name));
    const fresh = (await readdir(dir)).filter((f) => f.endsWith('.sql') && !done.has(f)).sort();
    for (const f of fresh) { await c.query(await readFile(new URL(f, dir), 'utf8')); await c.query('insert into migrations (name) values ($1)', [f]); }
    return fresh;
  });
}
