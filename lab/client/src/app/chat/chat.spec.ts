import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { ChatMessage, ChatStreamService } from '../chat-stream.service';
import { StreamEvent } from '../sse';
import { Chat } from './chat';
import { loadHistory, saveHistory } from './history';
import { Answer, Message, announce, applyEvent, canRetry, toHistory } from './message';

const answer = (over: Partial<Answer> = {}): Answer => ({ id: 2, role: 'assistant', text: '', state: 'waiting', note: '', tries: 1, retryable: false, ...over });

describe('message state (no Angular)', () => {
  it('ends every answer in its own state, with a note when it is not complete', () => {
    const half = applyEvent(answer(), { type: 'delta', text: 'Open ' });
    expect(half).toMatchObject({ state: 'writing', text: 'Open ' });
    expect(applyEvent(half, { type: 'done', finish: 'complete' })).toMatchObject({ state: 'complete', note: '' });
    expect(applyEvent(half, { type: 'done', finish: 'length' })).toMatchObject({ state: 'length', note: expect.stringContaining('Cut off') });
    expect(applyEvent(half, { type: 'error', code: 'lost', message: 'Lost.', retryable: true })).toMatchObject({ state: 'failed', text: 'Open ', note: 'Lost.' });
    expect(applyEvent(half, { type: 'stopped' })).toMatchObject({ state: 'stopped', note: expect.stringContaining('not complete') });
  });

  it('never sends a stopped or failed answer to the model', () => {
    const q = { id: 1, role: 'user' as const, text: 'Q' };
    const states = ['waiting', 'writing', 'complete', 'length', 'blocked', 'unknown', 'stopped', 'failed'] as const;
    const sent = states.filter((state) => toHistory([q, answer({ state, text: 'A' })]).length === 2);
    expect(sent).toEqual(['complete', 'length']);
  });

  it('gives the screen reader one sentence while writing, and the result at the end', () => {
    expect(announce(answer({ state: 'waiting' }))).toBe(announce(answer({ state: 'writing', text: 'Open Bill' })));
    expect(announce(answer({ state: 'complete', text: 'Open Billing.' }))).toBe('Assistant: Open Billing.');
    expect(announce(answer({ state: 'complete', text: 'word '.repeat(80) }))).toBe('Answer ready, 80 words.');
    expect(announce(answer({ state: 'stopped', text: 'Open', note: 'Stopped.' }))).toBe('Stopped.');
  });
});

describe('history and retries (no Angular)', () => {
  const lost = { type: 'error', code: 'lost', message: 'Lost.', retryable: true } as const;

  it('offers another try only when it can help, and at most three in total', () => {
    expect(canRetry(applyEvent(answer(), lost))).toBe(true);
    expect(canRetry(applyEvent(answer(), { ...lost, retryable: false }))).toBe(false);
    expect(canRetry(applyEvent(answer(), { type: 'stopped' }))).toBe(false);
    const third = applyEvent(answer({ tries: 3 }), lost);
    expect(canRetry(third)).toBe(false);
    expect(third.note).toContain('contact support');
  });

  it('says that it is slow, but only while nothing has arrived', () => {
    const slow = applyEvent(answer(), { type: 'slow' });
    expect(slow).toMatchObject({ state: 'waiting', note: expect.stringContaining('longer than usual') });
    const writing = applyEvent(slow, { type: 'delta', text: 'Hi' });
    expect(writing).toMatchObject({ state: 'writing', note: '' });
    expect(applyEvent(writing, { type: 'slow' })).toBe(writing);
  });

  it('starts empty when the saved data is not what we expect', () => {
    for (const bad of ['{', 'null', '{"id":1}', '[null]', '[{"id":1,"role":"assistant","text":"A"}]', '[{"id":1,"role":"system","text":"A"}]']) {
      sessionStorage.setItem('support-chat.v1', bad);
      expect(loadHistory()).toEqual([]);
    }
    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } } as unknown as Storage;
    expect(() => saveHistory([answer() as Message], blocked)).not.toThrow();
    expect(loadHistory(blocked)).toEqual([]);
  });
});

describe('chat on the screen', () => {
  let fixture: ComponentFixture<Chat>, el: HTMLElement;
  let calls: { history: ChatMessage[]; emit: (e: StreamEvent) => void; closed: boolean }[];

  beforeEach(async () => {
    sessionStorage.clear();
    calls = [];
    const stream = (history: ChatMessage[]) => new Observable<StreamEvent>((s) => {
      const call = { history, emit: (e: StreamEvent) => s.next(e), closed: false };
      calls.push(call);
      return () => { call.closed = true; };
    });
    TestBed.configureTestingModule({ providers: [{ provide: ChatStreamService, useValue: { stream } }] });
    await open();
  });

  /** Opening the page again: a new component, the same tab. */
  const open = async () => { fixture = TestBed.createComponent(Chat); el = fixture.nativeElement; await fixture.whenStable(); };

  const box = () => el.querySelector('textarea')!;
  const status = () => el.querySelector('[role=status]')!.textContent;
  const button = (name: string) => [...el.querySelectorAll('button')].find((b) => b.textContent === name)!;
  const press = async (key: string, init: KeyboardEventInit = {}) => { box().dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init })); await fixture.whenStable(); };
  const write = async (text: string) => { box().value = text; box().dispatchEvent(new Event('input')); await fixture.whenStable(); };
  const receive = async (e: StreamEvent) => { calls.at(-1)!.emit(e); await fixture.whenStable(); };

  it('sends with Enter, but not with Shift+Enter or while a keyboard is composing', async () => {
    await write('How do I export?');
    await press('Enter', { shiftKey: true });
    await press('Enter', { isComposing: true });
    expect(calls.length).toBe(0);
    await press('Enter');
    expect(calls[0].history).toEqual([{ role: 'user', content: 'How do I export?' }]);
    expect(box().value).toBe('');
  });

  it('keeps the next draft while an answer is still coming', async () => {
    await write('First'); await press('Enter');
    await write('Second'); await press('Enter');
    expect(calls.length).toBe(1);
    expect(box().value).toBe('Second');
  });

  it('stops the request, keeps the focus and the note, and leaves the half answer out of the next request', async () => {
    document.body.append(el);
    await write('Explain SSO'); await press('Enter');
    await receive({ type: 'delta', text: 'Open Sett' });
    button('Stop').focus(); button('Stop').click(); await fixture.whenStable();
    expect(calls[0].closed).toBe(true);
    expect(document.activeElement).toBe(button('Stop'));

    await write('And for Google?'); await press('Enter');
    expect(calls[1].history.map((m) => m.content)).toEqual(['Explain SSO', 'And for Google?']);
    expect(el.textContent).toContain('Stopped. This answer is not complete.');
  });

  it('changes the status text twice per answer, however many pieces arrive', async () => {
    const seen: (string | null)[] = [];
    await write('Q'); await press('Enter'); seen.push(status());
    for (let i = 0; i < 50; i++) { await receive({ type: 'delta', text: 'a ' }); seen.push(status()); }
    await receive({ type: 'done', finish: 'complete' }); seen.push(status());
    expect([...new Set(seen)]).toEqual(['The assistant is answering.', `Assistant: ${'a '.repeat(50)}`]);
  });

  it('shows model text as text, never as HTML', async () => {
    await write('Q'); await press('Enter');
    await receive({ type: 'delta', text: '<img src=x onerror=alert(1)>' });
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('app-chat-message:last-of-type .text')!.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('aborts the request when the user leaves the page', async () => {
    await write('Q'); await press('Enter');
    fixture.destroy();
    expect(calls[0].closed).toBe(true);
  });

  const fail = (retryable = true): StreamEvent => ({ type: 'error', code: 'x', message: 'It broke.', retryable });
  const ask = async (text: string) => { await write(text); await press('Enter'); };

  it('remembers the conversation after a reload, and never shows a cut answer as running', async () => {
    await ask('First'); await receive({ type: 'delta', text: 'One' }); await receive({ type: 'done', finish: 'complete' });
    await ask('Second'); await receive({ type: 'delta', text: 'Tw' });
    fixture.destroy(); await open();
    expect(el.textContent).toContain('One');
    expect(el.textContent).toContain('The page was reloaded');
    expect(button('Stop').getAttribute('aria-disabled')).toBe('true');
    button('Try again').click(); await fixture.whenStable();
    expect(calls.at(-1)!.history.map((m) => m.content)).toEqual(['First', 'One', 'Second']);
  });

  it('tries again with the same question, without the broken answer, and keeps the focus', async () => {
    document.body.append(el);
    await ask('Refund?'); await receive({ type: 'delta', text: 'Your refund is not' }); await receive(fail());
    button('Try again').focus(); button('Try again').click(); await fixture.whenStable();
    expect(calls[1].history).toEqual([{ role: 'user', content: 'Refund?' }]);
    expect(document.activeElement).toBe(box());
    await receive({ type: 'delta', text: 'Approved.' }); await receive({ type: 'done', finish: 'complete' });
    expect(el.querySelectorAll('app-chat-message').length).toBe(2);
    expect(el.textContent).not.toContain('is not');
  });

  it('stops offering after three tries, and never offers when it cannot help', async () => {
    await ask('Q');
    for (let i = 0; i < 2; i++) { await receive(fail()); button('Try again').click(); await fixture.whenStable(); }
    await receive(fail());
    expect(calls.length).toBe(3);
    expect(button('Try again')).toBeUndefined();
    await ask('Other'); await receive(fail(false));
    expect(button('Try again')).toBeUndefined();
  });

  it('New chat closes the running request and forgets everything', async () => {
    await ask('Private'); await receive({ type: 'delta', text: 'Half' });
    button('New chat').click(); await fixture.whenStable();
    expect(calls[0].closed).toBe(true);
    expect(sessionStorage.length).toBe(0);
    fixture.destroy(); await open();
    expect(el.textContent).not.toContain('Private');
  });

  it('keeps a question that is too long in the box, and says why', async () => {
    await ask('x'.repeat(4001));
    expect(calls.length).toBe(0);
    expect(box().value.length).toBe(4001);
    expect(el.textContent).toContain('4001 characters');
  });
});
