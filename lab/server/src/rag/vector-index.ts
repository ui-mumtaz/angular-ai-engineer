import type { Embedder } from './embed.js';
import type { Passage } from './ingest.js';
import type { Hit, Retriever } from './retriever.js';

/** 1 means the same direction, 0 means nothing in common. */
export function similarity(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new Error(`Vectors have different lengths: ${a.length} and ${b.length}`); // two different models
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i]! * b[i]!; aa += a[i]! ** 2; bb += b[i]! ** 2; }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}

/** What we embed: the headings give a short passage its topic. The customer never sees this version. */
export const textFor = (p: Passage & { path?: string[] }) => `${(p.path ?? [p.title, p.section]).join(' > ')}\n${p.text}`;

/** Search by meaning, in memory. It compares the question with every passage: fine for thousands, not for millions. */
export class VectorIndex implements Retriever {
  private constructor(private readonly embedder: Embedder, private readonly rows: { passage: Passage; vector: number[] }[], readonly tokens: number) {}

  static async build(embedder: Embedder, passages: readonly Passage[], text: (p: Passage) => string = textFor): Promise<VectorIndex> {
    const { vectors, tokens } = await embedder.embed(passages.map(text));
    return new VectorIndex(embedder, passages.map((passage, i) => ({ passage, vector: vectors[i]! })), tokens);
  }

  /** There is always a "best" passage, also for a question about the weather. `minScore` or the model has to say no. */
  async search(question: string, limit: number, minScore = 0): Promise<Hit[]> {
    const { vectors: [q] } = await this.embedder.embed([question]);
    return this.rows.map(({ passage, vector }) => ({ passage, score: similarity(q!, vector) }))
      .filter((h) => h.score > minScore).sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id)).slice(0, limit);
  }
}
