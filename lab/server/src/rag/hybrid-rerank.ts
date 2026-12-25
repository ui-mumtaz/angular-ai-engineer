import { z } from 'zod';
import type { AiProvider, Usage } from '../ai/contract.js';
import { renderPrompt } from '../prompts/registry.js';
import type { Hit } from './retriever.js';

/** Reads the question and a few passages together, and sorts them again. Slower than any search, so it only ever sees the best ones. */
export interface Reranker { rerank(question: string, hits: readonly Hit[]): Promise<Hit[]> }

const Order = z.object({ best: z.array(z.number().int()).max(10) });

/** The model only gives us numbers. A number that we don't know is ignored, and a passage that it forgets stays in the list, behind the others. */
export function applyOrder(hits: readonly Hit[], best: readonly number[]): Hit[] {
  const first = [...new Set(best)].map((n) => hits[n - 1]).filter((h) => h !== undefined);
  return [...first, ...hits.filter((h) => !first.includes(h))];
}

export class ModelReranker implements Reranker {
  constructor(private readonly provider: AiProvider, private readonly o: { timeoutMs?: number; onUsage?: (u: Usage) => void } = {}) {}

  async rerank(question: string, hits: readonly Hit[]): Promise<Hit[]> {
    if (hits.length < 2) return [...hits];
    const p = renderPrompt('passage-rerank', 1, { question, sources: hits.map(({ passage: x }) => ({ title: `${x.title}: ${x.section}`, text: x.text })) });
    const r = await this.provider.generateStructured({ instructions: p.instructions, input: p.input, schema: Order, schemaName: 'passage_order', maxOutputTokens: 1_500 }, AbortSignal.timeout(this.o.timeoutMs ?? 10_000));
    if (r.usage) this.o.onUsage?.(r.usage);
    return applyOrder(hits, r.data.best);
  }
}
