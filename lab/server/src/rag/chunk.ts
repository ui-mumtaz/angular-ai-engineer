import type { Passage } from './ingest.js';

/** A passage from a longer document. The path of headings says where it stands, the metadata says when it is valid and for whom. */
export interface Chunk extends Passage {
  path: string[];
  meta: Record<string, string>;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sentences = (s: string) => s.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/).filter(Boolean);

/** Whole sentences up to `max` characters. The next piece starts with the last sentence again, so a thought is not lost at the border. */
export function pack(text: string, max: number, overlap = 1): string[] {
  const all = sentences(text), out: string[] = [];
  let now: string[] = [];
  const size = (s: string[]) => s.join(' ').length;
  for (const s of all) {
    if (now.length && size([...now, s]) > max) {
      out.push(now.join(' '));
      now = overlap ? now.slice(-overlap) : [];
      if (size([...now, s]) > max) now = []; // no room for the repeated sentence
    }
    now.push(s); // one sentence that is longer than `max` stays whole: a half sentence helps nobody
  }
  if (now.length) out.push(now.join(' '));
  return out;
}

/** Markdown with headings of any depth. First we cut at the headings, and only sections that are still too long are cut again. */
export function toChunks(file: string, markdown: string, max = 600): Chunk[] {
  const src = markdown.replaceAll('\r\n', '\n');
  const front = src.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = Object.fromEntries((front?.[1] ?? '').split('\n').map((l) => l.match(/^(\w+):\s*(.+)$/)).filter((m) => m !== null).map((m) => [m[1]!, m[2]!.trim()]));
  const path: string[] = [], out: Chunk[] = [];
  let body: string[] = [];
  const flush = () => {
    const parts = pack(body.join('\n'), max); body = [];
    const names = path.filter(Boolean), id = `${file}#${names.slice(1).map(slug).join('/') || 'intro'}`;
    parts.forEach((text, i) => out.push({ id: parts.length > 1 ? `${id}-${i + 1}` : id, file, title: names[0] ?? file, section: names.at(-1) ?? '', path: [...names], meta, text }));
  };
  for (const line of src.slice(front?.[0].length ?? 0).split('\n')) {
    const h = line.match(/^(#{1,6}) (.+)$/);
    if (!h) { body.push(line); continue; }
    flush();
    path.length = h[1]!.length - 1; // a new heading closes all deeper ones
    path[h[1]!.length - 1] = h[2]!.trim();
  }
  flush();
  return out;
}
