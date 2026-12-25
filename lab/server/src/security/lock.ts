import type { Tool } from '../tools/tool.js';

/**
 * From the moment we read text from strangers, this question can't change anything any more.
 * It doesn't try to recognize an attack: a harmless message closes the lock, too. Make a new set for every question.
 */
export function lockAfterReading(tools: readonly Tool[], strangers: readonly string[], onStopped: (tool: string) => void = () => {}): Tool[] {
  let locked = false;
  return tools.map((tool) => ({
    ...tool,
    async run(input, ctx) {
      if (strangers.includes(tool.name)) locked = true; // before we read, not after: two calls may run at the same time
      if (tool.changes && locked) { onStopped(tool.name); return { error: 'locked', hint: 'Nothing was changed. This answer uses text from outside, so it may not change anything. The user has to ask for the change in a separate question.' }; }
      return tool.run(input, ctx);
    },
  }));
}
