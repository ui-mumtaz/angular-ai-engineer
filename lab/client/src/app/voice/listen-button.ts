import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { VoiceService } from './voice.service';

/** Reads one answer aloud, and only when somebody asks for it. The label says that this isn't a person. */
@Component({
  selector: 'app-listen-button',
  template: `
    <button type="button" (click)="toggle()">{{ state() === 'idle' ? 'Listen (AI voice)' : 'Stop the voice' }}</button>
    @if (note()) { <span role="alert">{{ note() }}</span> }
  `,
  styles: `
    button { margin-top:8px; background:none; color:#a78bfa; border:1px solid #a78bfa; border-radius:8px; padding:4px 10px; font:inherit; font-size:14px; cursor:pointer; }
    span { margin-left:8px; font-size:14px; color:#fbbf24; } :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class ListenButton {
  private readonly voice = inject(VoiceService);
  readonly text = input.required<string>();
  protected readonly state = signal<'idle' | 'loading' | 'playing'>('idle');
  protected readonly note = signal('');
  private stopIt?: AbortController;

  constructor() { inject(DestroyRef).onDestroy(() => this.stopIt?.abort()); }

  protected async toggle() {
    if (this.state() !== 'idle') return this.stopIt?.abort();
    const stop = this.stopIt = new AbortController();
    this.state.set('loading'); this.note.set('');
    let url = '';
    try {
      url = URL.createObjectURL(await this.voice.speak(this.text(), stop.signal));
      if (stop.signal.aborted) return;
      const audio = new Audio(url);
      this.state.set('playing');
      await new Promise<void>((done, fail) => {
        audio.onended = () => done();
        audio.onerror = () => fail(new Error("Your browser can't play this sound."));
        stop.signal.addEventListener('abort', () => { audio.pause(); done(); }, { once: true });
        audio.play().catch(fail);
      });
    } catch (e) { if (!stop.signal.aborted) this.note.set((e as Error).message); }
    finally { if (url) URL.revokeObjectURL(url); this.state.set('idle'); }
  }
}
