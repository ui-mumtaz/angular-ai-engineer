import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KnowledgeAnswer, KnowledgeApi, Passage } from './knowledge.api';
import { Knowledge } from './knowledge';
import { around } from './mark';

const citation = { id: 'upload/a.pdf#credits', title: 'Agreement', section: 'Credits', quote: 'within 30 days' };
const passage: Passage = { id: citation.id, title: 'Agreement', section: 'Credits', page: '2', before: 'Before it.', text: 'Ask within 30 days <img src=x>.', after: null };

describe('knowledge page', () => {
  let fixture: ComponentFixture<Knowledge>, el: HTMLElement, uploads: string[], answer: () => Promise<KnowledgeAnswer>, upload: () => Promise<{ title: string; passages: number; changed: boolean }>, signal: AbortSignal;

  beforeEach(async () => {
    uploads = []; upload = async () => ({ title: 'Agreement', passages: 9, changed: true });
    answer = async () => ({ outcome: 'answered', text: 'You have 30 days.', citations: [citation] });
    const api: Partial<KnowledgeApi> = {
      documents: async () => [{ file: 'refunds.md', title: 'Refunds', kind: null, passages: 4, loadedAt: '', visibleTo: 'everyone' }],
      upload: (f) => { uploads.push(f.name); return upload(); }, ask: (_q, s) => { signal = s; return answer(); }, passage: async () => passage,
    };
    TestBed.configureTestingModule({ providers: [{ provide: KnowledgeApi, useValue: api }] });
    fixture = TestBed.createComponent(Knowledge); el = fixture.nativeElement; document.body.append(el); await fixture.whenStable();
  });
  afterEach(() => { fixture.destroy(); });

  const choose = async (file: File) => {
    const input = el.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [file], configurable: true }); input.dispatchEvent(new Event('change')); await fixture.whenStable();
  };
  const ask = async (q: string) => { el.querySelector<HTMLInputElement>('#question')!.value = q; el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })); await fixture.whenStable(); };
  const click = async (name: string) => { [...el.querySelectorAll('button')].find((b) => b.textContent!.includes(name))!.click(); await fixture.whenStable(); };

  it('uploads a file and says how many passages are ready', async () => {
    await choose(new File(['# A'], 'a.md'));
    expect(uploads).toEqual(['a.md']); expect(el.textContent).toContain('9 passages are ready');
  });
  it('shows the reason from the server, and does not send a file that is too big', async () => {
    upload = async () => { throw new Error('We found no text in this file.'); };
    await choose(new File(['x'], 'scan.pdf'));
    expect(el.querySelector('[role=alert]')!.textContent).toBe('We found no text in this file.');
    await choose(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.pdf'));
    expect(uploads).toEqual(['scan.pdf']); expect(el.textContent).toContain('too big');
  });
  it('says who can see a document', () => { expect(el.querySelector('li')!.textContent).toContain('for everyone'); });
  it('opens a source, marks the quote, and never turns document text into HTML', async () => {
    await ask('How long?'); await click('Agreement: Credits');
    expect(el.querySelector('mark')!.textContent).toBe('within 30 days');
    expect(el.textContent).toContain('page 2'); expect(el.querySelector('app-source img')).toBeNull();
    expect(document.activeElement!.tagName).toBe('H3');
    await click('Close source'); expect(document.activeElement!.textContent).toBe('Agreement: Credits');
  });
  it('an answer without a proof has no list of sources', async () => {
    answer = async () => ({ outcome: 'not_found', text: "I couldn't find that.", citations: [] });
    await ask('Weather?'); expect(el.querySelector('.none')!.textContent).toContain("couldn't find"); expect(el.querySelector('ol')).toBeNull();
  });
  it('stops the request when the user leaves the page', async () => {
    answer = () => new Promise(() => {}); await ask('Slow?'); fixture.destroy(); expect(signal.aborted).toBe(true);
  });
  it('a quote that is not in the text marks nothing', () => { expect(around('abc', 'x')).toEqual({ before: 'abc', quote: '', after: '' }); expect(around('abc', '')).toEqual({ before: 'abc', quote: '', after: '' }); });
});
