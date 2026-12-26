import mammoth from 'mammoth';
import type { TextItem } from 'pdfjs-dist/types/src/display/api.js';

export type Kind = 'markdown' | 'pdf' | 'word';
/** Every format becomes the same thing: text with headings. `pages` exists only for a PDF. */
export interface Parsed { text: string; pages?: string[] }

/** The message is written for the person who uploads. It never contains a stack trace or a part of the file. */
export class UploadError extends Error {
  constructor(readonly code: 'type' | 'empty' | 'broken' | 'protected' | 'no_text' | 'too_long' | 'slow' | 'busy', message: string) { super(message); }
}

export const LIMITS = { bytes: 5 * 1024 * 1024, unpacked: 50 * 1024 * 1024, pages: 200, passages: 500, parseMs: 30_000 };
const KINDS: Record<string, Kind> = { md: 'markdown', pdf: 'pdf', docx: 'word' };

/** The name is only a claim. The first bytes have to say the same. */
export function kindOf(name: string, data: Uint8Array): Kind {
  const kind = KINDS[name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ''];
  if (!kind) throw new UploadError('type', 'Please choose a Markdown, PDF or Word file (.md, .pdf, .docx).');
  if (!data.length) throw new UploadError('empty', 'This file is empty.');
  const start = Buffer.from(data.subarray(0, 1024)).toString('latin1');
  if (kind === 'pdf' ? !start.includes('%PDF-') : kind === 'word' ? !start.startsWith('PK\x03\x04') : data.includes(0)) {
    throw new UploadError('type', "The content of this file doesn't fit its name.");
  }
  return kind;
}

/** A Word file is a ZIP archive. Its table of contents says how big everything is, so we can look before we unpack. */
export function unpackedSize(zip: Uint8Array): number {
  const b = Buffer.from(zip.buffer, zip.byteOffset, zip.byteLength), end = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0 || end + 22 > b.length) return Infinity;
  let at = b.readUInt32LE(end + 16), size = 0;
  for (let i = b.readUInt16LE(end + 10); i > 0; i--) {
    if (at + 46 > b.length || b.readUInt32LE(at) !== 0x02014b50) return Infinity;
    size += b.readUInt32LE(at + 24);
    at += 46 + b.readUInt16LE(at + 28) + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  return size;
}

export async function parse(kind: Kind, data: Uint8Array): Promise<Parsed> {
  const parsed = kind === 'pdf' ? await fromPdf(data) : kind === 'word' ? await fromWord(data) : fromMarkdown(data);
  // NFKC: some PDFs store "fi" as one single character, and then nobody finds the word "file".
  const clean = (s: string) => s.normalize('NFKC').replaceAll('\0', '');
  const text = clean(parsed.text);
  if (!/\p{L}{3}/u.test(text)) throw new UploadError('no_text', 'We found no text in this file. Is it a scan? Then it contains only pictures of text.');
  return { text, pages: parsed.pages?.map(clean) };
}

function fromMarkdown(data: Uint8Array): Parsed {
  try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(data) }; }
  catch { throw new UploadError('broken', "This isn't a text file in UTF-8. Please save it again with this encoding."); }
}

interface Line { text: string; size: number; y: number }

/** A PDF knows letters and positions, not paragraphs and headings. We rebuild what we need, and we can be wrong. */
async function fromPdf(data: Uint8Array): Promise<Parsed> {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(data), verbosity: 0 }); // a copy: the library takes the bytes away from us
  try {
    const pdf = await task.promise;
    if (pdf.numPages > LIMITS.pages) throw new UploadError('too_long', `This PDF has ${pdf.numPages} pages. The limit is ${LIMITS.pages}.`);
    const pages: { lines: Line[]; height: number }[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), lines: Line[] = [];
      for (const i of (await page.getTextContent()).items as TextItem[]) {
        if (!i.str) continue;
        const y = i.transform[5] as number, last = lines.at(-1);
        if (last && Math.abs(last.y - y) < last.size / 2) last.text += i.str; else lines.push({ text: i.str, size: i.height, y });
      }
      pages.push({ lines: lines.filter((l) => l.text.trim()), height: page.getViewport({ scale: 1 }).height });
    }
    return buildText(pages);
  } catch (err) {
    if (err instanceof UploadError) throw err;
    if ((err as Error).name === 'PasswordException') throw new UploadError('protected', 'This PDF needs a password. Please upload a version without one.');
    throw new UploadError('broken', "We can't read this PDF. It may be damaged.");
  } finally { await task.destroy(); }
}

export function buildText(pages: { lines: Line[]; height: number }[]): Parsed {
  // A line at the edge of the page that comes back on another page is a header or a footer. "Page 1" and "Page 2" count as the same.
  const mark = (l: Line) => `${Math.round(l.y)} ${l.text.trim().replace(/\d+/g, '#')}`;
  const seen = new Map<string, number>();
  for (const p of pages) for (const m of new Set(p.lines.map(mark))) seen.set(m, (seen.get(m) ?? 0) + 1);
  const real = pages.map((p) => p.lines.filter((l) => !(seen.get(mark(l))! > 1 && (l.y < p.height * 0.1 || l.y > p.height * 0.9))));

  // The size that most letters have is the normal text. Clearly bigger lines are headings.
  const letters = new Map<number, number>();
  for (const l of real.flat()) { const s = Math.round(l.size); letters.set(s, (letters.get(s) ?? 0) + l.text.length); }
  const normal = [...letters].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  const sizes = [...new Set(real.flat().map((l) => Math.round(l.size)).filter((s) => s > normal * 1.1))].sort((a, b) => b - a);
  const level = (l: Line) => Math.min(sizes.indexOf(Math.round(l.size)) + 1, 6); // 0 is normal text

  const text = real.flat().map((l) => (level(l) ? `\n${'#'.repeat(level(l))} ${l.text.trim()}\n` : l.text.trim())).join('\n');
  return { text: text.replace(/(\p{Ll})-\n(\p{Ll})/gu, '$1$2'), pages: real.map((ls) => ls.map((l) => l.text.trim()).join('\n').replace(/(\p{Ll})-\n(\p{Ll})/gu, '$1$2')) };
}

const plain = (html: string) => html.replace(/<[^>]*>/g, ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

/**
 * In a table, a row means nothing without its first line. So every row takes the names of the columns with it.
 * The table stays together for questions about all of it, and every row is also a small section of its own: a question is mostly about one row.
 */
function table(html: string, heading: string, level: number): string {
  const [head = [], ...rows] = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1]!.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => plain(c[1]!)));
  if (!rows.length) return head.join('; ');
  const lines = rows.map((r) => `${r.map((c, i) => (head[i] ? `${head[i]}: ${c}` : c)).join('; ')}.`);
  const deeper = '#'.repeat(Math.min(level + 1, 6));
  return `${lines.join('\n')}\n${rows.map((r, i) => `${deeper} ${(r[0] || `Row ${i + 1}`).slice(0, 80)}\n${lines[i]}`).join('\n')}\n${heading}`; // back to the section, for the text after the table
}

/** Word knows real headings, if the author used the heading styles. The HTML is only a step in between: no tag of it ever reaches a browser. */
async function fromWord(data: Uint8Array): Promise<Parsed> {
  if (unpackedSize(data) > LIMITS.unpacked) throw new UploadError('too_long', 'This Word file is too big when it is unpacked.');
  let html: string;
  try { html = (await mammoth.convertToHtml({ buffer: Buffer.from(data) }, { convertImage: mammoth.images.imgElement(async () => ({ src: '' })) })).value; }
  catch { throw new UploadError('broken', "We can't read this Word file. It may be damaged."); }
  let heading = '', level = 1;
  const safe = (t: string) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;'); // plain() runs once more at the end
  const text = html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>|<table>([\s\S]*?)<\/table>/g, (_, n: string | undefined, title: string, t: string) => {
    if (!n) return `\n${safe(table(t, heading, level))}\n`;
    level = +n; heading = `${'#'.repeat(level)} ${plain(title)}`;
    return `\n${safe(heading)}\n`;
  }).replace(/<\/(p|li)>/g, '\n');
  return { text: text.split('\n').map(plain).join('\n') };
}
