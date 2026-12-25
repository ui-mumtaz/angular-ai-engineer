import { createHash } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { inTransaction } from '../db/db.js';
import type { Access } from './access.js';
import type { Embedder } from './embed.js';
import type { Passage } from './ingest.js';
import type { Hit, Retriever } from './retriever.js';
import { textFor } from './vector-index.js';

/** pgvector reads a vector as text: "[0.1,0.2]". It travels as a parameter, like every other value. */
const toSql = (v: readonly number[]) => `[${v.join(',')}]`;
type Stored = Passage & { path?: string[]; meta?: Record<string, string> };

/** The same search as before, but the passages live in PostgreSQL. */
export class PgIndex implements Retriever {
  constructor(private readonly pool: Pool, private readonly embedder: Embedder) {}

  /** Replaces one document completely, or not at all. An unchanged document costs one small query and no tokens. `also` runs inside the same transaction. */
  async save(file: string, passages: readonly Stored[], access: Access, also?: (c: PoolClient) => Promise<void>): Promise<{ changed: boolean; tokens: number }> {
    if (!passages.length) throw new Error(`${file}: no passages. Use remove() to delete a document`);
    const fingerprint = createHash('sha256').update(JSON.stringify([this.embedder.model, passages.map((p) => [p.id, textFor(p), p.meta ?? {}])])).digest('hex');
    const known = await this.pool.query('select 1 from documents where file = $1 and fingerprint = $2', [file, fingerprint]);
    if (known.rowCount) { // the same text, but maybe somebody else may see it now
      await this.pool.query('update documents set customer_id = $2, audience = $3 where file = $1', [file, access.customerId, access.audience]);
      return { changed: false, tokens: 0 };
    }
    const { vectors, tokens } = await this.embedder.embed(passages.map(textFor)); // before the transaction: never wait for the internet while you hold a lock
    await inTransaction(this.pool, async (c) => {
      await c.query(`insert into documents (file, fingerprint, customer_id, audience) values ($1, $2, $3, $4)
        on conflict (file) do update set fingerprint = excluded.fingerprint, customer_id = excluded.customer_id, audience = excluded.audience, loaded_at = now()`, [file, fingerprint, access.customerId, access.audience]);
      await c.query('delete from passages where file = $1', [file]);
      for (const [i, p] of passages.entries()) {
        await c.query('insert into passages (id, file, position, title, section, body, meta, model, embedding) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
          [p.id, file, i, p.title, p.section, p.text, p.meta ?? {}, this.embedder.model, toSql(vectors[i]!)]);
      }
      await also?.(c);
    });
    return { changed: true, tokens };
  }

  /** Deletes a document and, through the foreign key, all its passages. */
  async remove(file: string): Promise<boolean> { return !!(await this.pool.query('delete from documents where file = $1', [file])).rowCount; }

  /** Call it with the complete list of files: whatever isn't there any more must not be quoted any more. */
  async removeOthers(files: readonly string[]): Promise<string[]> {
    return (await this.pool.query<{ file: string }>('delete from documents where file <> all($1) returning file', [files])).rows.map((r) => r.file);
  }

  /** This search doesn't know who is asking, so it only finds public pages. For everything else, there is HybridIndex. */
  async search(question: string, limit: number): Promise<Hit[]> {
    const { vectors: [q] } = await this.embedder.embed([question]);
    // <=> is the cosine distance: 0 is the same direction. The order must use the operator itself, or the index can't help.
    const { rows } = await this.pool.query<{ id: string; file: string; title: string; section: string; body: string; score: number }>(
      `select p.id, p.file, p.title, p.section, p.body, 1 - (embedding <=> $1::vector) as score
         from passages p join documents d using (file) where model = $2 and d.customer_id is null and d.audience = 'customers'
        order by embedding <=> $1::vector limit $3`, [toSql(q!), this.embedder.model, limit]);
    return rows.map(({ body, score, ...p }) => ({ passage: { ...p, text: body }, score }));
  }
}
