import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { ChatMessage, ChatStreamService } from '../chat-stream.service';
import { StreamEvent } from '../sse';
import { Chat } from './chat';
import { Answer, announce, applyEvent, toHistory } from './message';

const answer = (over: Partial<Answer> = {}): Answer => ({ id: 2, role: 'assistant', text: '', state: 'waiting', note: '', ...over });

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

describe('chat on the screen', () => {
  let fixture: ComponentFixture<Chat>, el: HTMLElement;
  let calls: { history: ChatMessage[]; emit: (e: StreamEvent) => void; closed: boolean }[];

  beforeEach(async () => {
    calls = [];
    const stream = (history: ChatMessage[]) => new Observable<StreamEvent>((s) => {
      const call = { history, emit: (e: StreamEvent) => s.next(e), closed: false };
      calls.push(call);
      return () => { call.closed = true; };
    });
    TestBed.configureTestingModule({ providers: [{ provide: ChatStreamService, useValue: { stream } }] });
    fixture = TestBed.createComponent(Chat);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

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
});
