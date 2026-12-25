import { createHash } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { inTransaction } from '../db/db.js';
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
  async save(file: string, passages: readonly Stored[], also?: (c: PoolClient) => Promise<void>): Promise<{ changed: boolean; tokens: number }> {
    if (!passages.length) throw new Error(`${file}: no passages. Use remove() to delete a document`);
    const fingerprint = createHash('sha256').update(JSON.stringify([this.embedder.model, passages.map((p) => [p.id, textFor(p), p.meta ?? {}])])).digest('hex');
    const known = await this.pool.query('select 1 from documents where file = $1 and fingerprint = $2', [file, fingerprint]);
    if (known.rowCount) return { changed: false, tokens: 0 };
    const { vectors, tokens } = await this.embedder.embed(passages.map(textFor)); // before the transaction: never wait for the internet while you hold a lock
    await inTransaction(this.pool, async (c) => {
      await c.query('insert into documents (file, fingerprint) values ($1, $2) on conflict (file) do update set fingerprint = excluded.fingerprint, loaded_at = now()', [file, fingerprint]);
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

  async search(question: string, limit: number): Promise<Hit[]> {
    const { vectors: [q] } = await this.embedder.embed([question]);
    // <=> is the cosine distance: 0 is the same direction. The order must use the operator itself, or the index can't help.
    const { rows } = await this.pool.query<{ id: string; file: string; title: string; section: string; body: string; score: number }>(
      `select id, file, title, section, body, 1 - (embedding <=> $1::vector) as score
         from passages where model = $2
        order by embedding <=> $1::vector limit $3`, [toSql(q!), this.embedder.model, limit]);
    return rows.map(({ body, score, ...p }) => ({ passage: { ...p, text: body }, score }));
  }
}
