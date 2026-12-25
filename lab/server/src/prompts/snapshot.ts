import { followUpExample } from './follow-up.js';
import { knowledgeExample } from './knowledge-answer.js';
import { pageExample } from './page-reading.js';
import { prompts, renderPrompt, type RenderedPrompt } from './registry.js';
import { screenExample } from './screen-reading.js';
import { supportExample } from './support-answer.js';
import { triageExample } from './ticket-triage.js';

/** The exact text the model would receive, one entry per published version. */
export const snapshots = () => [
  ...prompts['support-answer'].map((p) => renderPrompt('support-answer', p.version, supportExample)),
  ...prompts['ticket-triage'].map((p) => renderPrompt('ticket-triage', p.version, triageExample)),
  ...prompts['knowledge-answer'].map((p) => renderPrompt('knowledge-answer', p.version, knowledgeExample)),
  ...prompts['passage-rerank'].map((p) => renderPrompt('passage-rerank', p.version, knowledgeExample)),
  ...prompts['screen-reading'].map((p) => renderPrompt('screen-reading', p.version, screenExample)),
  ...prompts['page-reading'].map((p) => renderPrompt('page-reading', p.version, pageExample)),
  ...prompts['follow-up'].map((p) => renderPrompt('follow-up', p.version, followUpExample)),
].map((r: RenderedPrompt) => ({ file: `${r.ref}.txt`, text: `--- instructions ---\n${r.instructions}\n\n--- input ---\n${r.input}\n` }));
export const SNAPSHOT_DIR = new URL('./snapshots/', import.meta.url);
