import type { Passage } from './ingest.js';

export interface Hit { passage: Passage; score: number }

/** The rest of the application only knows this. Later lessons replace the search behind it. */
export interface Retriever {
  search(question: string, limit: number): Promise<Hit[]>;
}

const STOP = new Set('a an and are be can do does for from get how i if in is it me my of on or our that the to we what when where which who will with you your'.split(' '));
export const words = (s: string) => (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w));

/**
 * Word search in memory (BM25): a rare word counts more than a common one, and a long passage has no advantage.
 * It finds words, not meaning. That's its limit, and the reason for the next lesson.
 */
export class WordIndex implements Retriever {
  private readonly docs: { passage: Passage; counts: Map<string, number>; length: number }[];
  private readonly inDocs = new Map<string, number>();
  private readonly average: number;

  constructor(passages: readonly Passage[]) {
    this.docs = passages.map((passage) => {
      const all = words(`${passage.title} ${passage.section} ${passage.text}`), counts = new Map<string, number>();
      for (const w of all) counts.set(w, (counts.get(w) ?? 0) + 1);
      for (const w of counts.keys()) this.inDocs.set(w, (this.inDocs.get(w) ?? 0) + 1);
      return { passage, counts, length: all.length };
    });
    this.average = this.docs.reduce((n, d) => n + d.length, 0) / (this.docs.length || 1);
  }

  async search(question: string, limit: number): Promise<Hit[]> {
    const asked = [...new Set(words(question))];
    return this.docs.map(({ passage, counts, length }) => ({
      passage,
      score: asked.reduce((sum, w) => {
        const n = counts.get(w) ?? 0, d = this.inDocs.get(w) ?? 0;
        return sum + Math.log(1 + (this.docs.length - d + 0.5) / (d + 0.5)) * (n * 2.2) / (n + 1.2 * (0.25 + 0.75 * length / this.average));
      }, 0),
    })).filter((h) => h.score > 0).sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id)).slice(0, limit);
  }
}
