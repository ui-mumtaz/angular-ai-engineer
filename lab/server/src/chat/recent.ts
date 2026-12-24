import type { ChatMessage } from '../ai/contract.js';

/**
 * The newest messages that fit, starting with a question. The last question always stays.
 * Characters are a rough limit (about 4 per token in English, fewer in many other languages), but they cost no extra call.
 */
export function recent(messages: ChatMessage[], maxChars = 24_000): { messages: ChatMessage[]; trimmed: boolean } {
  let start = messages.length - 1, size = messages[start]!.content.length;
  while (start > 0 && size + messages[start - 1]!.content.length <= maxChars) size += messages[--start]!.content.length;
  while (start < messages.length - 1 && messages[start]!.role !== 'user') start++; // an answer without its question only confuses
  return { messages: messages.slice(start), trimmed: start > 0 };
}
