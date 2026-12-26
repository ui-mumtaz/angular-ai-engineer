import type { AgentState } from '../agent/state.js';
import type { Tool } from '../tools/tool.js';

/**
 * From the moment the model has read text that isn't ours, this question can't change anything any more.
 * It doesn't try to recognize an attack: a harmless text closes the lock, too. Make a new set for every question.
 * A change that the model asked for in the same round is fine: it was decided before the text arrived.
 */
export function lockAfterReading(tools: readonly Tool[], isFromStrangers: (tool: string, output: unknown) => boolean, onStopped: (tool: string) => void = () => {}, before: AgentState['steps'] = []): Tool[] {
  // After a crash, another server goes on. What was read before the crash still counts.
  let locked = before.some((s) => s.results.some((r) => !r.failed && isFromStrangers(s.calls.find((c) => c.id === r.id)?.name ?? '', JSON.parse(r.output))));
  return tools.map((tool) => ({
    ...tool,
    async run(input, ctx) {
      if (tool.changes && locked) { onStopped(tool.name); return { error: 'locked', hint: 'Nothing was changed. This answer uses text from an uploaded document, so it may not change anything. Tell the customer to ask for the change in a new, separate question.' }; }
      const output = await tool.run(input, ctx);
      if (isFromStrangers(tool.name, output)) locked = true;
      return output;
    },
  }));
}
