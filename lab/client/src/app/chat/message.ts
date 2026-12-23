import type { ChatMessage } from '../chat-stream.service';
import type { StreamEvent } from '../sse';

/** Everything that can continue or end an answer. Stop is an event like the others. */
export type AnswerEvent = StreamEvent | { type: 'stopped' };

export type AnswerState = 'waiting' | 'writing' | 'complete' | 'length' | 'blocked' | 'unknown' | 'stopped' | 'failed';

export interface Question { id: number; role: 'user'; text: string }
export interface Answer { id: number; role: 'assistant'; text: string; state: AnswerState; note: string }
export type Message = Question | Answer;

const NOTE = {
  complete: '',
  length: 'Cut off: the answer hit its length limit.',
  blocked: 'The provider blocked this answer.',
  unknown: 'The answer may be incomplete.',
};

export const isOpen = (m?: Message) => m?.role === 'assistant' && (m.state === 'waiting' || m.state === 'writing');

/** Old answer + event = new answer. No Angular, no network, so it's easy to test. */
export function applyEvent(answer: Answer, event: AnswerEvent): Answer {
  switch (event.type) {
    case 'delta': return { ...answer, state: 'writing', text: answer.text + event.text };
    case 'done': return { ...answer, state: event.finish, note: NOTE[event.finish] };
    case 'error': return { ...answer, state: 'failed', note: event.message };
    case 'stopped': return { ...answer, state: 'stopped', note: 'Stopped. This answer is not complete.' };
  }
}

/** What the model may see: every question, and only answers that the model ended, by itself or at the length limit. */
export function toHistory(messages: Message[]): ChatMessage[] {
  return messages
    .filter((m) => m.role === 'user' || m.state === 'complete' || m.state === 'length')
    .map((m) => ({ role: m.role, content: m.text }));
}

/** One sentence for the screen reader. It doesn't change while the answer is being written. */
export function announce(last?: Message): string {
  if (last?.role !== 'assistant') return '';
  if (isOpen(last)) return 'The assistant is answering.';
  if (last.note) return last.note;
  return last.text.length <= 300 ? `Assistant: ${last.text}` : `Answer ready, ${last.text.trim().split(/\s+/).length} words.`;
}
