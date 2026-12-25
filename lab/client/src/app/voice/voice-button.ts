import { Component, DestroyRef, inject, output, signal } from '@angular/core';
import { Recording, VoiceService } from './voice.service';

export const MAX_SECONDS = 60;

/** Press once to speak, press again to stop. It gives the text to its parent, and it never sends anything on its own. */
@Component({
  selector: 'app-voice-button',
  template: `
    <button type="button" [attr.aria-pressed]="state() === 'recording'" [attr.aria-disabled]="state() === 'working'" (click)="toggle()">
      {{ state() === 'recording' ? 'Stop recording' : 'Speak' }}
    </button>
    <span role="status">{{ note() }}</span>
  `,
  styles: `
    button { background:none; color:#22d3ee; border:1px solid #22d3ee; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; }
    button[aria-pressed=true] { background:#ff5c7a; color:#06101f; border-color:#ff5c7a; } button[aria-disabled=true] { opacity:.45; }
    span { margin-left:8px; font-size:14px; color:#fbbf24; } :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class VoiceButton {
  private readonly voice = inject(VoiceService);
  readonly text = output<string>();
  protected readonly state = signal<'idle' | 'starting' | 'recording' | 'working'>('idle');
  protected readonly note = signal('');
  private recording?: Recording;
  private timer?: ReturnType<typeof setTimeout>;
  private gone = false;

  constructor() { inject(DestroyRef).onDestroy(() => { this.gone = true; clearTimeout(this.timer); this.recording?.cancel(); }); }

  protected async toggle() {
    if (this.state() === 'recording') return this.finish();
    if (this.state() !== 'idle') return; // a second click while the browser still asks for permission
    this.state.set('starting'); this.note.set('');
    try {
      const recording = await this.voice.record();
      if (this.gone) return recording.cancel(); // the page changed while the browser was asking
      this.recording = recording; this.state.set('recording'); this.note.set('We are listening.');
      this.timer = setTimeout(() => this.finish(), MAX_SECONDS * 1000); // a forgotten microphone costs trust and money
    } catch (e) { this.state.set('idle'); this.note.set((e as Error).message); }
  }

  private async finish() {
    clearTimeout(this.timer);
    this.state.set('working'); this.note.set('Writing down what you said…');
    try {
      const sound = await this.recording!.stop(); this.recording = undefined;
      const text = await this.voice.transcribe(sound);
      this.note.set('Please check the text, and then send it.'); this.text.emit(text);
    } catch (e) { this.note.set((e as Error).message); } finally { this.state.set('idle'); }
  }
}
