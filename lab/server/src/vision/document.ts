import { z } from 'zod';
import type { AiProvider, Media, Usage } from '../ai/contract.js';
import { renderPrompt } from '../prompts/registry.js';
import type { Passage } from '../rag/ingest.js';
import type { OpenDocument, Page } from './document-pages.js';

export const PageReading = z.object({ text: z.string().max(12_000), charts: z.array(z.string().max(1_000)).max(5), unreadable: z.number().int().min(0) });
export type PageReading = z.infer<typeof PageReading>;

export interface ReadPage {
  number: number;
  /** Who made this text: the file itself, or a model that looked at a picture. */
  by: 'file' | 'model';
  text: string;
  /** Reasons for a person to look at the original page. */
  doubts: string[];
}

const HOLE = '[unreadable]';
/** "1,557.00" and "1557.00" are the same number. A lonely point at the end belongs to the sentence. */
export const numbersIn = (s: string) => (s.match(/\d[\d.,:]*/g) ?? []).map((n) => n.replace(/[.,:]+$/, '').replaceAll(',', ''));
const words = (s: string) => s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Numbers that only one of two readings has. Two readings can make the same mistake, so an empty list is a good sign and no proof. */
export function differentNumbers(a: string, b: string): string[] {
  const left = numbersIn(a), right = numbersIn(b), only = (x: string[], y: string[]) => { const rest = [...y]; return x.filter((n) => { const i = rest.indexOf(n); if (i < 0) return true; rest.splice(i, 1); return false; }); };
  return [...new Set([...only(left, right), ...only(right, left)])];
}

/** The page also has real text in the file: then we know for free which words the model must not lose. */
export const lostWords = (fromFile: string, reading: string) => { const seen = new Set(words(reading)); return [...new Set(words(fromFile))].filter((w) => !seen.has(w)); };

async function look(provider: AiProvider, picture: Media, signal: AbortSignal) {
  const prompt = renderPrompt('page-reading', 1, {});
  const { data, usage } = await provider.generateStructured({ instructions: prompt.instructions, input: prompt.input, media: [{ ...picture, detail: 'high' }], schema: PageReading, schemaName: 'page_reading', maxOutputTokens: 6_000 }, signal);
  return { text: [data.text, ...data.charts.map((c) => `Chart: ${c}`)].join('\n').trim(), body: data.text, usage };
}

/** Each page is read twice, by two calls that don't know each other. It doubles a small price, and it finds numbers that nobody should trust. */
export async function readPage(provider: AiProvider, doc: OpenDocument, page: Page, { twice = true, longSide = 1600, signal = AbortSignal.timeout(60_000) } = {}): Promise<{ page: ReadPage; usage: Usage; second?: string }> {
  if (page.how === 'text') return { page: { number: page.number, by: 'file', text: page.text, doubts: [] }, usage: { inputTokens: 0, outputTokens: 0 } };
  const picture = await doc.draw(page.number, longSide);
  const [a, b] = await Promise.all(Array.from({ length: twice ? 2 : 1 }, () => look(provider, picture, signal)));
  const doubts: string[] = [];
  const holes = a!.text.split(HOLE).length - 1; // we count them ourselves
  if (holes) doubts.push(`${holes} unreadable place${holes > 1 ? 's' : ''}`);
  const numbers = b ? differentNumbers(a!.body, b.body) : [];
  if (numbers.length) doubts.push(`two readings disagree about: ${numbers.join(', ')}`);
  const lost = lostWords(page.text, a!.text);
  if (lost.length) doubts.push(`missing words: ${lost.slice(0, 10).join(', ')}`);
  const sum = (k: keyof Usage) => (a!.usage?.[k] ?? 0) + (b?.usage?.[k] ?? 0);
  return { page: { number: page.number, by: 'model', text: a!.text, doubts }, usage: { inputTokens: sum('inputTokens'), outputTokens: sum('outputTokens') }, ...(b && { second: b.text }) };
}

/** A passage never crosses the border of a page, so every quote has exactly one page number. */
export function pagePassages(file: string, title: string, pages: readonly ReadPage[], max = 900): Passage[] {
  return pages.flatMap((p) => {
    const parts: string[] = [];
    for (const line of p.text.split('\n').map((l) => l.trim()).filter(Boolean)) {
      if (parts.length && parts.at(-1)!.length + line.length < max) parts[parts.length - 1] += `\n${line}`; else parts.push(line);
    }
    return parts.map((text, i) => ({ id: `${file}#page-${p.number}${parts.length > 1 ? `-${i + 1}` : ''}`, file, title, section: `Page ${p.number}`, text }));
  });
}
