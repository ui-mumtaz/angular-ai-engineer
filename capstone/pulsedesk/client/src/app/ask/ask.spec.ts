import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Api, ApiError } from '../api';
import { Ask, plain } from './ask';

const answer = { id: 'm1', role: 'assistant', text: 'You have <b>14</b> days.', detail: { pages: [{ title: 'Refunds', section: 'Time limit', own: false }] }, helpful: null };
const stream = (...events: object[]) => new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''));

it('takes only the stars of bold text away', () => {
  expect(plain('Go to **Settings → Members** and **Invite**.')).toBe('Go to Settings → Members and Invite.');
  expect(plain('2 ** 3 and **')).toBe('2 ** 3 and **');
});

describe('assistant page', () => {
  let fixture: ComponentFixture<Ask>, el: HTMLElement, sent: { question: string; requestId: string }[], open: () => Promise<Response>;
  const settle = async () => { for (let i = 0; i < 3; i++) { await new Promise((r) => setTimeout(r, 5)); await fixture.whenStable(); } };
  const click = async (name: string) => { [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!.click(); await settle(); };
  const ask = async (text: string) => { const box = el.querySelector('textarea')!; box.value = text; box.dispatchEvent(new Event('input')); el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })); await settle(); };
  beforeEach(async () => {
    sent = []; open = async () => stream({ type: 'step', label: 'Reading the help pages' }, { type: 'answer', message: answer });
    const api = { get: async () => [], post: vi.fn(async (path: string) => (path === '/conversations' ? { id: 'c1', title: 'x', updatedAt: '' } : undefined)), delete: async () => {}, open: (_m: string, _p: string, body: any) => { sent.push(body); return open(); } };
    TestBed.configureTestingModule({ providers: [{ provide: Api, useValue: api }] });
    fixture = TestBed.createComponent(Ask); el = fixture.nativeElement; await settle();
  });

  it('shows the answer as text, with the pages, and tells a screen reader once', async () => {
    await ask('How long?');
    expect(el.querySelector('.assistant .text')!.textContent).toBe(answer.text); expect(el.querySelector('.assistant b')).toBeNull();
    expect(el.textContent).toContain('Refunds: Time limit'); expect(el.querySelector('[role=status]')!.textContent).toContain('Answer: You have');
  });
  it('the line breaks: "Try again" sends the same request id, and the question is there only once', async () => {
    open = async () => stream({ type: 'step', label: 'Reading' }); await ask('How long?');
    expect(el.querySelector('[role=alert]')!.textContent).toContain('Your question is saved');
    open = async () => stream({ type: 'answer', message: answer }); await click('Try again');
    expect(sent).toHaveLength(2); expect(sent[1]!.requestId).toBe(sent[0]!.requestId); expect(el.querySelectorAll('article.user')).toHaveLength(1); expect(el.querySelector('[role=alert]')).toBeNull();
  });
  it('shows the sentence of the server when it says no', async () => {
    open = async () => { throw new ApiError('Please wait a moment.', 'too_many', 429); }; await ask('Hi');
    expect(el.querySelector('[role=alert]')!.textContent).toBe('Please wait a moment.');
  });
  it('an answer for another conversation does not land on the screen', async () => {
    let go!: (r: Response) => void; open = () => new Promise((r) => { go = r; });
    await ask('How long?'); await click('New conversation'); go(stream({ type: 'answer', message: answer })); await settle();
    expect(el.querySelectorAll('article')).toHaveLength(0);
  });
});
