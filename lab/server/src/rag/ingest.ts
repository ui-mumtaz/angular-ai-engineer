import { readdir, readFile } from 'node:fs/promises';

/** One piece of a document that can answer a question on its own, and that we can point to. */
export interface Passage {
  /** Stable and readable, for example "refunds.md#time-limit". */
  id: string;
  file: string;
  title: string;
  section: string;
  text: string;
  /** It belongs to the customer who asks, and it isn't one of our public pages. */
  own?: boolean;
}
export const KNOWLEDGE_DIR = new URL('../../../knowledge/', import.meta.url);

/** The simplest cut that works for our own Markdown files: one passage for every "## " section. */
export function toPassages(file: string, markdown: string): Passage[] {
  const [head = '', ...sections] = markdown.replaceAll('\r\n', '\n').split(/^## /m);
  const title = head.match(/^# (.+)$/m)?.[1]?.trim();
  if (!title) throw new Error(`${file}: a document needs a "# Title" line`);
  return sections.map((s) => {
    const [section = '', ...body] = s.split('\n');
    return { id: `${file}#${section.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`, file, title, section: section.trim(), text: body.join('\n').trim() };
  }).filter((p) => p.text);
}

export async function ingest(dir: URL = KNOWLEDGE_DIR): Promise<Passage[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md')).sort();
  const all = (await Promise.all(files.map(async (f) => toPassages(f, await readFile(new URL(f, dir), 'utf8'))))).flat();
  const twice = all.find((p, i) => all.findIndex((q) => q.id === p.id) !== i);
  if (twice) throw new Error(`Two passages have the id ${twice.id}`); // a citation must point to exactly one place
  return all;
}
