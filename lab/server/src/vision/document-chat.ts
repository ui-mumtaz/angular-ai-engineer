import { z } from 'zod';
import type { AiProvider } from '../ai/contract.js';
import { renderPrompt } from '../prompts/registry.js';
import { askKnowledge, type KnowledgeAnswer } from '../rag/ask.js';
import type { Retriever } from '../rag/retriever.js';
import type { ReadPage } from './document.js';

export interface Turn { question: string; answer: string }
export interface DocumentAnswer {
  outcome: KnowledgeAnswer['outcome'];
  text: string;
  /** What we really searched for. Good to see when an answer is strange. */
  searched: string;
  sources: { page: number; quote: string; readByModel: boolean; doubts: string[] }[];
  tokens: number;
}
const Complete = z.object({ question: z.string().min(1).max(400) });
/** The older turns are only there to understand a word like "it". */
const TURNS = 3;

/** "And what about that?" can't be searched. So we first make a question that stands on its own. */
export async function completeQuestion(provider: AiProvider, turns: readonly Turn[], question: string, signal?: AbortSignal, version = 2): Promise<{ question: string; tokens: number }> {
  if (!turns.length) return { question, tokens: 0 };
  const prompt = renderPrompt('follow-up', version, { turns: turns.slice(-TURNS), question });
  const { data, usage } = await provider.generateStructured({ instructions: prompt.instructions, input: prompt.input, schema: Complete, schemaName: 'complete_question', maxOutputTokens: 800 }, signal);
  return { question: data.question, tokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0) };
}

const used = (a: KnowledgeAnswer) => (a.usage?.inputTokens ?? 0) + (a.usage?.outputTokens ?? 0);

export async function askDocument(provider: AiProvider, index: Retriever, pages: readonly ReadPage[], turns: readonly Turn[], question: string, { limit = 3, signal = AbortSignal.timeout(60_000) } = {}): Promise<DocumentAnswer> {
  const complete = await completeQuestion(provider, turns, question, signal);
  let a = await askKnowledge(provider, index, complete.question, { limit, signal }), searched = complete.question, tokens = complete.tokens + used(a);
  if (a.outcome !== 'answered' && searched !== question) { // we may have made the question worse: one more try with the customer's own words
    const again = await askKnowledge(provider, index, question, { limit, signal }); tokens += used(again);
    if (again.outcome === 'answered') { a = again; searched = question; }
  }
  // The best page has a hole in it? Then "not found" may only mean "not readable".
  const hard = pages.find((p) => p.doubts.length && a.hits[0]?.passage.section === `Page ${p.number}`);
  return {
    outcome: a.outcome, searched, tokens,
    text: a.outcome === 'answered' ? a.text : `I couldn't find that in this document.${hard ? ` But page ${hard.number} is hard to read, so please look at the original page.` : ''}`,
    sources: a.citations.map((c) => {
      const page = pages.find((p) => c.section === `Page ${p.number}`)!;
      // The quote is really in our copy of the page. If a model made that copy, only the original page can prove it.
      return { page: page.number, quote: c.quote, readByModel: page.by === 'model', doubts: page.doubts };
    }),
  };
}
