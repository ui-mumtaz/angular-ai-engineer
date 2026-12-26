import { DatePipe } from '@angular/common';
import { Component, inject, input, output, resource, signal } from '@angular/core';
import { Api } from '../api';

interface Reply { id: string; author: string; fromTeam: boolean; text: string; at: string }

/** What both sides have written, and a box for the next word. The same part for customers and for our team. */
@Component({
  selector: 'app-replies',
  imports: [DatePipe],
  template: `
    @if (replies.error(); as e) { <p role="alert">{{ e.message }}</p> }
    @if (replies.hasValue()) {
      @for (r of replies.value(); track r.id) { <div class="reply" [class.team]="r.fromTeam"><small>{{ r.fromTeam ? 'Our team' : 'Customer' }}, {{ r.at | date: 'medium' }}</small><p class="text">{{ r.text }}</p></div> }
    }
    <form (submit)="$event.preventDefault(); send()">
      <label [attr.for]="'reply-' + ticket()">{{ label() }}</label>
      <textarea [id]="'reply-' + ticket()" rows="4" maxlength="4000" [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
      <div class="row"><button type="submit" [attr.aria-disabled]="busy() || !text().trim()">Send</button><span role="status">{{ note() }}</span><ng-content /></div>
    </form>
  `,
  styles: `:host { display:block; margin-top:12px; } .reply { border-left:3px solid var(--line); padding-left:12px; margin-bottom:10px; } .team { border-color:var(--main); } textarea { margin-bottom:8px; }`,
})
export class Replies {
  private readonly api = inject(Api);
  readonly ticket = input.required<string>();
  readonly label = input('Your answer');
  readonly sent = output<void>();
  readonly text = signal('');
  /** Did the text start as a suggestion of the model? The page of our team sets it. */
  readonly usedDraft = signal(false);
  protected readonly busy = signal(false);
  protected readonly note = signal('');
  private requestId = crypto.randomUUID();
  protected readonly replies = resource({ params: () => this.ticket(), loader: ({ params }) => this.api.get<Reply[]>(`/tickets/${params}/replies`) });

  protected async send() {
    if (this.busy() || !this.text().trim()) return;
    this.busy.set(true); this.note.set('');
    try {
      await this.api.post(`/tickets/${this.ticket()}/replies`, { text: this.text().trim(), requestId: this.requestId, ...(this.usedDraft() && { usedDraft: true }) });
      this.text.set(''); this.usedDraft.set(false); this.requestId = crypto.randomUUID(); // only now: a second try must be the same request
      this.note.set('Sent.'); this.replies.reload(); this.sent.emit();
    } catch (e) { this.note.set((e as Error).message); } finally { this.busy.set(false); }
  }
}
