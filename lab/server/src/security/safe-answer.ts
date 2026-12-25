import type { ChatMessage, ToolProvider } from '../ai/contract.js';
import { answerWithTools } from '../tools/answer-with-tools.js';
import type { Tool } from '../tools/tool.js';
import type { Who } from '../tools/who.js';
import { onlyOurLinks } from './links.js';
import { lockAfterReading } from './lock.js';

/** Tools that return text from strangers. A new tool like that belongs in here. */
export const STRANGERS = ['read_messages'] as const;
/** Demo address: ".example" is reserved, so nobody can own it. */
export const OUR_HOSTS = ['help.acme-desk.example'] as const;

/** The loop from lesson 12, with a lock in front of the tools and a check behind the answer. No line in here asks the model for help. */
export async function safeAnswer(provider: ToolProvider, tools: readonly Tool[], who: Who, messages: ChatMessage[], options: Parameters<typeof answerWithTools>[4] = {}) {
  const stopped: string[] = [];
  const a = await answerWithTools(provider, lockAfterReading(tools, STRANGERS, (name) => stopped.push(name)), who, messages, options);
  const { text, removed } = onlyOurLinks(a.text, OUR_HOSTS);
  // The screen shows both facts next to the answer, because a fooled model can also write "I added 4 seats" when nothing was added.
  return { ...a, text, linksRemoved: removed, stopped };
}
