import { Message, applyEvent, isOpen } from './message';

/** Only this tab, and gone when the tab is closed. Support questions are customer data, and computers are shared. */
const KEY = 'support-chat.v1';
const KEEP = 100;

export function saveHistory(messages: Message[], store: Storage = sessionStorage): void {
  try {
    if (messages.length) store.setItem(KEY, JSON.stringify(messages.slice(-KEEP)));
    else store.removeItem(KEY);
  } catch { /* storage is full or blocked: the chat still works, it just isn't remembered */ }
}

/** Saved data can be old, half written or edited by hand. If anything looks wrong, we start empty. */
export function loadHistory(store: Storage = sessionStorage): Message[] {
  try {
    const saved: unknown = JSON.parse(store.getItem(KEY) ?? '[]');
    if (!Array.isArray(saved) || !saved.every(isMessage)) return [];
    return saved.map((m) => (isOpen(m) && m.role === 'assistant' ? applyEvent(m, RELOADED) : m)); // nobody is writing this answer any more
  } catch { return []; }
}

const RELOADED = { type: 'error', code: 'reloaded', message: 'The page was reloaded before this answer was complete.', retryable: true } as const;
const STATES = ['waiting', 'writing', 'complete', 'length', 'blocked', 'unknown', 'stopped', 'failed'];

function isMessage(value: unknown): value is Message {
  const m = value as Message | null;
  if (typeof m?.id !== 'number' || typeof m.text !== 'string') return false;
  return m.role === 'user' || (m.role === 'assistant' && STATES.includes(m.state) && typeof m.note === 'string' && typeof m.tries === 'number' && typeof m.retryable === 'boolean');
}
