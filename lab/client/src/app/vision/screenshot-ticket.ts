import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ScreenshotDraft, VisionService } from './vision.service';

const KINDS: Record<string, string> = { person_name: 'a name', email: 'an email address', phone: 'a phone number', address: 'an address', payment_card: 'a payment card', password_or_key: 'a password or a key' };

/** Picture in, draft out, and a person sends the ticket. */
@Component({
  selector: 'app-screenshot-ticket',
  template: `
    <h2>Report an error with a picture</h2>
    <label for="shot">Screenshot (PNG, JPEG or WebP)</label>
    <input #file id="shot" type="file" accept="image/png,image/jpeg,image/webp" [disabled]="busy()" (change)="read($any($event.target).files[0])" />
    <p class="hint">Please cover passwords and card numbers before you send a picture.</p>
    <p role="status">{{ status() }}</p>
    @if (preview(); as src) { <img [src]="src" alt="The picture that you chose" /> }
    @if (draft(); as d) {
      @if (d.privateData.length) { <p class="warn">This picture shows {{ kinds(d) }}. Please don't share it with anybody else.</p> }
      @if (d.draftId) {
        <form (submit)="$event.preventDefault(); send(d)">
          <label for="code">Error code @if (d.code && !d.code.sure) { <strong class="warn">Please compare it with the picture</strong> }</label>
          <input id="code" autocomplete="off" [value]="code()" (input)="code.set($any($event.target).value)" />
          @if (d.errorMessage) { <p>“{{ d.errorMessage }}”</p> }
          @if (d.help) { <p class="help">{{ d.help }}</p> }
          <label for="note">What did you want to do?</label>
          <textarea id="note" rows="2" [value]="note()" (input)="note.set($any($event.target).value)"></textarea>
          <button type="submit" [disabled]="busy()">Send ticket</button>
        </form>
      }
    }
  `,
  styles: `
    h2 { margin:0 0 12px; font-size:16px; color:#a78bfa; } label { display:block; margin:10px 0 6px; font-size:14px; }
    img { max-width:100%; max-height:260px; border:1px solid #2a3a66; border-radius:8px; }
    input, textarea { box-sizing:border-box; width:100%; background:#0b1020; color:#e5ecff; border:1px solid #6b7fb5; border-radius:8px; padding:8px; font:inherit; }
    .hint { color:#8ea0c9; font-size:14px; } .warn { color:#fbbf24; font-size:14px; } .help { color:#22d3ee; }
    button { margin-top:10px; background:#22d3ee; color:#06101f; border:0; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; }
    :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class ScreenshotTicket {
  private readonly api = inject(VisionService);
  private readonly file = viewChild.required<ElementRef<HTMLInputElement>>('file');
  protected readonly busy = signal(false);
  protected readonly status = signal('');
  protected readonly preview = signal('');
  protected readonly draft = signal<ScreenshotDraft | null>(null);
  protected readonly code = signal('');
  protected readonly note = signal('');

  protected kinds = (d: ScreenshotDraft) => d.privateData.map((k) => KINDS[k] ?? 'private data').join(', ');

  protected async read(file?: File) {
    if (!file || this.busy()) return;
    this.reset(); this.preview.set(URL.createObjectURL(file)); this.busy.set(true); this.status.set('Reading your picture…');
    try {
      const d = await this.api.read(file);
      this.draft.set(d); this.code.set(d.code?.value ?? ''); this.status.set(d.message);
    } catch (e) { this.status.set((e as Error).message); } finally { this.busy.set(false); }
  }

  protected async send(d: ScreenshotDraft) {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const { id } = await this.api.send(d.draftId!, this.code().trim(), this.note().trim());
      this.reset(); this.note.set(''); this.file().nativeElement.value = ''; this.status.set(`Ticket ${id} was sent.`);
    } catch (e) { this.status.set((e as Error).message); } finally { this.busy.set(false); }
  }

  private reset() { if (this.preview()) URL.revokeObjectURL(this.preview()); this.preview.set(''); this.draft.set(null); this.code.set(''); }
}
