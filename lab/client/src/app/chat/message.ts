import type { ChatMessage } from '../chat-stream.service';
import type { StreamEvent } from '../sse';

/** Everything that can happen to an answer. Stop is an event like the others, and so is a long wait. */
export type AnswerEvent = StreamEvent | { type: 'stopped' } | { type: 'slow' };
export const goesOn = (event: AnswerEvent) => event.type === 'delta' || event.type === 'slow';

export type AnswerState = 'waiting' | 'writing' | 'complete' | 'length' | 'blocked' | 'unknown' | 'stopped' | 'failed';

export interface Question { id: number; role: 'user'; text: string }
export interface Answer { id: number; role: 'assistant'; text: string; state: AnswerState; note: string; tries: number; retryable: boolean; trimmed?: boolean }
export type Message = Question | Answer;

const NOTE = {
  complete: '',
  length: 'Cut off: the answer hit its length limit.',
  blocked: 'The provider blocked this answer.',
  unknown: 'The answer may be incomplete.',
};

/** The first try, and two more by the user. After that, another click is not help. */
const MAX_TRIES = 3;
export const canRetry = (m?: Message) => m?.role === 'assistant' && m.state === 'failed' && m.retryable && m.tries < MAX_TRIES;
export const newAnswer = (id: number, tries = 1): Answer => ({ id, role: 'assistant', text: '', state: 'waiting', note: '', tries, retryable: false });

export const isOpen = (m?: Message) => m?.role === 'assistant' && (m.state === 'waiting' || m.state === 'writing');

/** Old answer + event = new answer. No Angular, no network, so it's easy to test. */
export function applyEvent(answer: Answer, event: AnswerEvent): Answer {
  switch (event.type) {
    case 'delta': return { ...answer, state: 'writing', note: '', text: answer.text + event.text };
    case 'slow': return answer.state === 'waiting' ? { ...answer, note: 'This is taking longer than usual. You can wait, or stop.' } : answer;
    case 'done': return { ...answer, state: event.finish, note: NOTE[event.finish], trimmed: event.trimmed };
    case 'error': {
      const lastTry = event.retryable && answer.tries >= MAX_TRIES;
      return { ...answer, state: 'failed', retryable: event.retryable, note: lastTry ? `${event.message} That was try ${MAX_TRIES}. Please contact support.` : event.message };
    }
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
  if (last.note) return last.note;
  if (isOpen(last)) return 'The assistant is answering.';
  return last.text.length <= 300 ? `Assistant: ${last.text}` : `Answer ready, ${last.text.trim().split(/\s+/).length} words.`;
}
