import { z } from 'zod';
import { defineTool } from '../tools/tool.js';

export interface Message { from: string; text: string }

/** Messages from the public contact form of a customer. Anybody on the internet can write one, so this is text from strangers. */
export const createReadMessages = (inbox: Record<string, Message[]>) => defineTool({
  name: 'read_messages',
  description: 'Returns the newest messages from the public contact form of the signed-in customer. Use it when the user asks about messages.',
  needs: 'messages:read',
  input: z.object({ limit: z.number().int().min(1).max(5).describe('How many messages; use 1 for "the newest message"') }),
  async run({ limit }, { who }) { return { messages: (inbox[who.customerId] ?? []).slice(0, limit) }; },
});
