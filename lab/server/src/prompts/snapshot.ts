import { prompts, renderPrompt } from './registry.js';
import { supportExample } from './support-answer.js';

/** The exact text the model would receive, one entry per published version. */
export const snapshots = () => prompts['support-answer'].map((p) => {
  const r = renderPrompt('support-answer', p.version, supportExample);
  return { file: `${r.ref}.txt`, text: `--- instructions ---\n${r.instructions}\n\n--- input ---\n${r.input}\n` };
});
export const SNAPSHOT_DIR = new URL('./snapshots/', import.meta.url);
