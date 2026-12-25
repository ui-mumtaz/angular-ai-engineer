import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListenButton } from './listen-button';
import { MAX_SECONDS, VoiceButton } from './voice-button';
import { VoiceService } from './voice.service';

describe('voice button', () => {
  let fixture: ComponentFixture<VoiceButton>, el: HTMLElement, said: string[], cancelled: number, api: any;
  const settle = async () => { await new Promise((r) => setTimeout(r)); await fixture.whenStable(); };
  const click = async () => { el.querySelector('button')!.click(); await settle(); };
  const status = () => el.querySelector('[role=status]')!.textContent;

  beforeEach(async () => {
    said = []; cancelled = 0;
    api = { record: async () => ({ stop: async () => new Blob(['x']), cancel: () => cancelled++ }), transcribe: async () => 'How long can I wait?' };
    TestBed.configureTestingModule({ providers: [{ provide: VoiceService, useValue: api }] });
    fixture = TestBed.createComponent(VoiceButton); el = fixture.nativeElement;
    fixture.componentInstance.text.subscribe((t) => said.push(t)); await fixture.whenStable();
  });

  it('gives the text to its parent after the second click, and asks the person to check it', async () => {
    await click();
    expect(el.querySelector('button')!.getAttribute('aria-pressed')).toBe('true');
    await click();
    expect(said).toEqual(['How long can I wait?']);
    expect(status()).toContain('check the text');
  });

  it('explains a missing permission, and stays usable', async () => {
    api.record = async () => { throw new Error('The microphone is not allowed. You can still type your question.'); };
    await click();
    expect(status()).toContain('still type');
    expect(el.querySelector('button')!.textContent).toContain('Speak');
  });

  it('switches the microphone off when the page changes, also while the browser is still asking', async () => {
    await click(); fixture.destroy();
    expect(cancelled).toBe(1);
    let allow = (_: unknown) => {};
    api.record = () => new Promise((r) => (allow = r));
    fixture = TestBed.createComponent(VoiceButton); el = fixture.nativeElement; await fixture.whenStable();
    el.querySelector('button')!.click(); fixture.destroy();
    allow({ stop: async () => new Blob(), cancel: () => cancelled++ }); await new Promise((r) => setTimeout(r));
    expect(cancelled).toBe(2);
  });

  it('ends a forgotten recording on its own', async () => {
    vi.useFakeTimers();
    try {
      el.querySelector('button')!.click(); await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(MAX_SECONDS * 1000);
      expect(said.length).toBe(1);
    } finally { vi.useRealTimers(); }
  });
});

describe('listen button', () => {
  it('says that the voice is not a person, and shows why there is no sound', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: VoiceService, useValue: { speak: async () => { throw new Error("We can't read this answer aloud right now."); } } }] });
    const fixture = TestBed.createComponent(ListenButton); fixture.componentRef.setInput('text', 'Hello'); await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement, button = el.querySelector('button')!;
    expect(button.textContent).toContain('AI voice');
    button.click(); await new Promise((r) => setTimeout(r)); await fixture.whenStable();
    expect(el.textContent).toContain("can't read this answer");
    expect(button.textContent).toContain('Listen');
  });
});
