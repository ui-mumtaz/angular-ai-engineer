import type { Pool } from 'pg';
import { toChunks, type Chunk } from '../rag/chunk.js';
import type { PgIndex } from '../rag/pg-index.js';
import { kindOf, LIMITS, UploadError, type Kind, type Parsed } from './parse.js';
import { parseSafely } from './parse-safely.js';

export interface DocumentInfo { file: string; title: string; kind: Kind | null; passages: number; loadedAt: string }
export interface PassageView { id: string; title: string; section: string; page: string | null; before: string | null; text: string; after: string | null }

/** Uploads live in their own folder, so nobody can replace our own page "refunds.md" by uploading a file with that name. */
export const uploadName = (name: string) => `upload/${name.normalize('NFC').split(/[\\/]/).at(-1)!.replace(/[\p{C}]/gu, '').trim().slice(-120)}`;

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
  async add(name: string, data: Uint8Array): Promise<{ file: string; title: string; kind: Kind; passages: number; changed: boolean; tokens: number }> {
    const kind = kindOf(name, data), file = uploadName(name);
    const passages = toUploadPassages(file, file.slice(7), await parseSafely(kind, data)), title = passages[0]!.title;
    const r = await this.index.save(file, passages, async (c) => { await c.query('update documents set title = $2, kind = $3, bytes = $4 where file = $1', [file, title, kind, data.length]); });
    return { file, title, kind, passages: passages.length, ...r };
  }

  async list(): Promise<DocumentInfo[]> {
    return (await this.pool.query<DocumentInfo>(
      `select d.file, coalesce(d.title, min(p.title)) as title, d.kind, count(p.id)::int as passages, d.loaded_at as "loadedAt"
         from documents d join passages p using (file) group by d.file order by d.loaded_at desc, d.file limit 200`)).rows;
  }

  /** One passage with its neighbors: a quote is easier to judge when you see what stands around it. */
  async passage(id: string): Promise<PassageView | undefined> {
    return (await this.pool.query<PassageView>(
      `select p.id, p.title, p.section, p.meta->>'page' as page, p.body as text,
              (select body from passages where file = p.file and position = p.position - 1) as before,
              (select body from passages where file = p.file and position = p.position + 1) as after
         from passages p where p.id = $1`, [id])).rows[0];
  }
}
