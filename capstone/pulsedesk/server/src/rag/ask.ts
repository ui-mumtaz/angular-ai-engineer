import { z } from 'zod';
import type { AiProvider, Usage } from '../ai/contract.js';
import { renderPrompt } from '../prompts/registry.js';
import { unprovenNumbers } from './claims.js';
import type { Hit, Retriever } from './retriever.js';

export const Grounded = z.object({
  found: z.boolean(),
  answer: z.string().max(1000),
  citations: z.array(z.object({ source: z.number().int(), quote: z.string().max(500) })).max(5),
});

export interface Citation { id: string; title: string; section: string; quote: string }
export interface KnowledgeAnswer {
  /** `no_match`: search found nothing, so no model was called. `not_found`: the model read the passages and saw no answer. `unproven`: it answered, but the proof was wrong. */
  outcome: 'answered' | 'no_match' | 'not_found' | 'unproven';
  text: string;
  citations: Citation[];
  hits: Hit[];
  usage?: Usage;
}
const SORRY = "I couldn't find that in our help pages. Would you like to ask a person?";
const plain = (s: string) => s.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();

/** A citation counts only if this source was really sent, and the quote is really in it. The model can't vouch for itself. */
export function checkCitations(hits: readonly Hit[], raw: z.infer<typeof Grounded>['citations']): Citation[] | undefined {
  const checked = raw.map(({ source, quote }) => {
    const p = hits[source - 1]?.passage;
    return p && plain(quote).length >= 10 && plain(p.text).includes(plain(quote)) ? { id: p.id, title: p.title, section: p.section, quote } : undefined;
  });
  return checked.length && checked.every((c) => c !== undefined) ? checked : undefined;
}

/** Search first, then answer from what was found, then check the proof. */
export async function askKnowledge(provider: AiProvider, retriever: Retriever, question: string, { limit = 3, signal = AbortSignal.timeout(45_000) } = {}): Promise<KnowledgeAnswer> {
  const hits = await retriever.search(question, limit);
  if (!hits.length) return { outcome: 'no_match', text: SORRY, citations: [], hits };
  const prompt = renderPrompt('knowledge-answer', 2, { question, sources: hits.map(({ passage: p }) => ({ title: `${p.title}: ${p.section}${p.own ? ' (own document of this customer)' : ''}`, text: p.text })) });
  const { data, usage } = await provider.generateStructured({ instructions: prompt.instructions, input: prompt.input, schema: Grounded, schemaName: 'knowledge_answer', maxOutputTokens: 1_500 }, signal);
  if (!data.found || !data.answer.trim()) return { outcome: 'not_found', text: SORRY, citations: [], hits, usage };
  const citations = checkCitations(hits, data.citations);
  if (!citations) return { outcome: 'unproven', text: SORRY, citations: [], hits, usage };
  const proof = citations.map((c) => c.quote).join(' ');
  if (unprovenNumbers(data.answer, proof, question).length) return { outcome: 'unproven', text: SORRY, citations: [], hits, usage };
  return { outcome: 'answered', text: data.answer, citations, hits, usage };
}
