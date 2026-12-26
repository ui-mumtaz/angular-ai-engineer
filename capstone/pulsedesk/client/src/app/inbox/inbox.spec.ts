import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Api } from '../api';
import { Inbox } from './inbox';

const ticket = { id: '7', text: '<img src=x>', source: 'form', status: 'open', at: '2026-12-26T06:00:00Z', customer: 'Alder Studio', askedBy: 'Anna', facts: {}, category: 'billing', priority: 'high', sentiment: 'angry', summary: 'Charged twice.', refundRequested: true };

describe('inbox of our team', () => {
  let fixture: ComponentFixture<Inbox>, el: HTMLElement, posts: [string, any][], fail: boolean, draft: object;
  const settle = async () => { for (let i = 0; i < 3; i++) { await new Promise((r) => setTimeout(r, 5)); await fixture.whenStable(); } };
  const click = async (name: string) => { [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!.click(); await settle(); };
  const type = (text: string) => { const b = el.querySelector('textarea')!; b.value = text; b.dispatchEvent(new Event('input')); };
  beforeEach(async () => {
    posts = []; fail = false; draft = { found: true, text: 'You have 14 days.', sources: [{ title: 'Refunds', section: 'Time limit', quote: 'within 14 days' }] };
    const api = { get: async (p: string) => (p === '/inbox' ? [ticket] : []), post: async (p: string, body: any) => { posts.push([p, body]); if (fail) throw new Error('Please try again.'); return p.endsWith('/draft') ? draft : { ok: true }; } };
    TestBed.configureTestingModule({ providers: [{ provide: Api, useValue: api }] });
    fixture = TestBed.createComponent(Inbox); el = fixture.nativeElement; await settle(); await click('Answer');
  });

  it('a ticket is only text', () => { expect(el.querySelector('img')).toBeNull(); expect(el.textContent).toContain('<img src=x>'); });
  it('a suggestion lands in the box, and nothing is sent until a person clicks', async () => {
    await click('Suggest an answer');
    expect(el.querySelector('textarea')!.value).toBe('You have 14 days.'); expect(posts.map((p) => p[0])).toEqual(['/tickets/7/draft']); expect(el.querySelector('q')!.textContent).toBe('within 14 days');
    await click('Send'); expect(posts[1]![0]).toBe('/tickets/7/replies'); expect(posts[1]![1].usedDraft).toBe(true);
  });
  it('a suggestion never goes over the words of a person', async () => {
    type('My own words'); await click('Suggest an answer');
    expect(el.querySelector('textarea')!.value).toBe('My own words');
  });
  it('a second try after an error is the same request', async () => {
    type('Hello'); fail = true; await click('Send'); expect(el.textContent).toContain('Please try again.'); fail = false; await click('Send');
    expect(posts[1]![1].requestId).toBe(posts[0]![1].requestId); expect(el.querySelector('textarea')!.value).toBe('');
  });
});
