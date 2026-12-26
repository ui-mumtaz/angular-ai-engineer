import type { Pool } from 'pg';
import type { Who } from '../tools/who.js';
import { accessValues, allowed } from './access.js';
import type { Embedder } from './embed.js';
import type { Hit, Retriever } from './retriever.js';
import type { Reranker } from './hybrid-rerank.js';

/** Only passages whose metadata has these values. For convenience, not for secrets: the author of a file writes its metadata. */
export type Where = Record<string, string>;
export interface HybridOptions {
  where?: Where;
  /** How many passages each search brings. More than we need, so that the fusion and the reranker have something to choose from. */
  candidates?: number;
  reranker?: Reranker;
  onProblem?: (what: string) => void;
}
type Row = { id: string; file: string; title: string; section: string; body: string; own: boolean; score: number };
const toHits = (rows: Row[]): Hit[] => rows.map(({ body, score, ...p }) => ({ passage: { ...p, text: body }, score }));

/**
 * Two lists become one. The scores of two searches can't be compared, so only the places count: 1 / (60 + place), added up.
 * A passage that both lists know wins against a passage that only one of them likes. 60 is the value from the original paper (Cormack and others, 2009).
 */
export function fuse(lists: readonly (readonly Hit[])[], limit: number, k = 60): Hit[] {
  const all = new Map<string, Hit>();
  for (const list of lists) list.forEach((h, i) => {
    const known = all.get(h.passage.id);
    all.set(h.passage.id, { passage: h.passage, score: (known?.score ?? 0) + 1 / (k + i + 1) });
  });
  return [...all.values()].sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id)).slice(0, limit);
}

/**
 * Search by word and by meaning in one database, then one list, then (if you want) a second look by a model.
 * Every method needs to know who is asking. There is no search without it, so nobody can forget it.
 */
export class HybridIndex {
  constructor(private readonly pool: Pool, private readonly embedder: Embedder, private readonly o: HybridOptions = {}) {}

  /** The rest of the application asks questions, and never thinks about permissions. This is a search for exactly one person. */
  for(who: Who): Retriever { return { search: (question, limit) => this.search(who, question, limit) }; }

  /**
   * Word search. `any`: one of the words is enough, and more words give a better place. `all`: every word must be there, that's what PostgreSQL does
   * if you use plainto_tsquery or websearch_to_tsquery directly. For a question in a whole sentence, that finds almost nothing.
   */
  async words(who: Who, question: string, limit: number, need: 'any' | 'all' = 'any'): Promise<Hit[]> {
    const query = need === 'all' ? `plainto_tsquery('english', $1)` : `replace(plainto_tsquery('english', $1)::text, ' & ', ' | ')::tsquery`;
    return toHits((await this.pool.query<Row>(
      `select p.id, p.file, p.title, p.section, p.body, d.audience = 'customers' and d.customer_id is not null as own, ts_rank(words, query) as score
         from passages p join documents d using (file), (select ${query} as query) as asked
        where words @@ query and meta @> $2 and ${allowed(4, 5)}
        order by score desc, p.id limit $3`, [question, this.o.where ?? {}, limit, ...accessValues(who)])).rows);
  }

  /** Vector search, as in lesson 15, plus the filter. */
  async meaning(who: Who, question: string, limit: number): Promise<Hit[]> {
    const { vectors: [q] } = await this.embedder.embed([question]);
    return toHits((await this.pool.query<Row>(
      `select p.id, p.file, p.title, p.section, p.body, d.audience = 'customers' and d.customer_id is not null as own, 1 - (embedding <=> $1::vector) as score
         from passages p join documents d using (file) where model = $2 and meta @> $3 and ${allowed(5, 6)}
        order by embedding <=> $1::vector limit $4`, [`[${q!.join(',')}]`, this.embedder.model, this.o.where ?? {}, limit, ...accessValues(who)])).rows);
  }

  /** If the provider for the embeddings is down, the word search still works. A weaker answer is better than none, but somebody has to know about it. */
  async both(who: Who, question: string, limit: number): Promise<Hit[]> {
    const n = Math.max(limit, this.o.candidates ?? 20);
    const [words, meaning] = await Promise.all([
      this.words(who, question, n),
      this.meaning(who, question, n).catch((e: Error) => { this.o.onProblem?.(`meaning: ${e.message}`); return []; }),
    ]);
    return fuse([meaning, words], limit);
  }

  async search(who: Who, question: string, limit: number): Promise<Hit[]> {
    if (!this.o.reranker) return this.both(who, question, limit);
    const candidates = await this.both(who, question, 10);
    const sorted = await this.o.reranker.rerank(question, candidates).catch((e: Error) => { this.o.onProblem?.(`rerank: ${e.message}`); return candidates; });
    return sorted.slice(0, limit);
  }
}
