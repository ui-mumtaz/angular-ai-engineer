import { z } from 'zod';
import { defineTool } from '../tools/tool.js';
import type { EarlierRun } from './run-store.js';
import type { Who } from '../tools/who.js';

/** Memory as a tool: the model asks for it when it needs it, and `who` decides whose memory it is. */
export const earlierConversations = (earlier: (who: Who, limit?: number) => Promise<EarlierRun[]>) => defineTool({
  name: 'earlier_conversations',
  description: 'Returns the last 3 finished conversations of this user with the support agent: date, question, answer, and the number of a request to a person if there was one. Use it when the customer talks about something from before. It shows what was said then, not what is true now.',
  needs: 'history:read',
  input: z.object({}),
  async run(_, { who }) {
    return { conversations: (await earlier(who, 3)).map((r) => ({ date: r.at.toISOString().slice(0, 10), question: r.goal.slice(0, 300), answer: r.answer.slice(0, 500), ...(r.handover && { request_id: r.handover }) })) };
  },
});
