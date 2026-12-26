import type { Pool } from 'pg';
import { accessValues, allowed, type Access } from '../rag/access.js';
import { toChunks, type Chunk } from '../rag/chunk.js';
import type { PgIndex } from '../rag/pg-index.js';
import type { Who } from '../tools/who.js';
import { kindOf, LIMITS, UploadError, type Kind, type Parsed } from './parse.js';
import { parseSafely } from './parse-safely.js';

export interface DocumentInfo { file: string; title: string; kind: Kind | null; passages: number; loadedAt: string; visibleTo: 'everyone' | 'your company' | 'our team' }
export interface PassageView { id: string; title: string; section: string; page: string | null; before: string | null; text: string; after: string | null }

/**
 * Uploads live in the folder of their customer. So nobody can replace our own page "refunds.md", or the file of another customer, by using its name.
 * The folder comes from the session, and never from the request.
 */
export const uploadName = (who: Who, name: string) => `${who.can.has('docs:staff') ? 'staff' : who.customerId}/${name.normalize('NFC').split(/[\\/]/).at(-1)!.replace(/[\p{C}]/gu, '').trim().slice(-120)}`;

const flat = (s: string) => s.replace(/\s+/g, ' ').trim();

/** From text to passages: the cut of lesson 14, plus the page, plus an id that exists only once. */
export function toUploadPassages(file: string, name: string, { text, pages }: Parsed): Chunk[] {
  const used = new Map<string, number>(), pageTexts = pages?.map(flat);
  let page = 0;
  const all = toChunks(file, text).flatMap((c) => {
    // One "sentence" can be endless, for example a list without a single dot. The embedding model has a limit, so we cut the rest hard.
    const parts = c.text.match(/[\s\S]{1,4000}/g) ?? [];
    return parts.map((t) => {
      const n = (used.get(c.id) ?? 0) + 1; used.set(c.id, n);
      if (pageTexts) { const at = pageTexts.findIndex((p, i) => i >= page && p.includes(flat(t).slice(0, 40))); if (at >= 0) page = at; }
      return { ...c, title: c.title === file ? name : c.title, path: c.path.length ? c.path : [name], id: n > 1 ? `${c.id}~${n}` : c.id, text: t, meta: pageTexts ? { ...c.meta, page: String(page + 1) } : c.meta };
    });
  });
  if (!all.length) throw new UploadError('no_text', 'We found headings, but no text below them.');
  if (all.length > LIMITS.passages) throw new UploadError('too_long', `This document has ${all.length} passages. The limit is ${LIMITS.passages}.`);
  return all;
}

export class Documents {
  constructor(private readonly pool: Pool, private readonly index: PgIndex) {}

  /** Check, read, cut, save. Nothing is stored before all of the earlier steps worked. */
  async add(who: Who, name: string, data: Uint8Array): Promise<{ file: string; title: string; kind: Kind; passages: number; changed: boolean; tokens: number }> {
    const kind = kindOf(name, data), file = uploadName(who, name), staff = who.can.has('docs:staff');
    const access: Access = staff ? { customerId: null, audience: 'staff' } : { customerId: who.customerId, audience: 'customers' }; // never public: that is a different decision
    const passages = toUploadPassages(file, file.slice(file.indexOf('/') + 1), await parseSafely(kind, data)), title = passages[0]!.title;
    const r = await this.index.save(file, passages, access, async (c) => { await c.query('update documents set title = $2, kind = $3, bytes = $4 where file = $1', [file, title, kind, data.length]); });
    return { file, title, kind, passages: passages.length, ...r };
  }

  async list(who: Who): Promise<DocumentInfo[]> {
    return (await this.pool.query<DocumentInfo>(
      `select d.file, coalesce(d.title, min(p.title)) as title, d.kind, count(p.id)::int as passages, d.loaded_at as "loadedAt",
              case when d.audience = 'staff' then 'our team' when d.customer_id is null then 'everyone' else 'your company' end as "visibleTo"
         from documents d join passages p using (file) where ${allowed(1, 2)} group by d.file order by d.loaded_at desc, d.file limit 200`, accessValues(who))).rows;
  }

  /** One passage with its neighbors: a quote is easier to judge when you see what stands around it. The same rule again: an id is easy to guess. */
  async passage(who: Who, id: string): Promise<PassageView | undefined> {
    return (await this.pool.query<PassageView>(
      `select p.id, p.title, p.section, p.meta->>'page' as page, p.body as text,
              (select body from passages where file = p.file and position = p.position - 1) as before,
              (select body from passages where file = p.file and position = p.position + 1) as after
         from passages p join documents d using (file) where p.id = $1 and ${allowed(2, 3)}`, [id, ...accessValues(who)])).rows[0];
  }
}
