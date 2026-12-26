import { Component, ElementRef, afterNextRender, inject, Injector, resource, signal, viewChild } from '@angular/core';
import { Citation, KnowledgeAnswer, KnowledgeApi } from './knowledge.api';
import { Source } from './source';

const MAX_MB = 5;

@Component({
  selector: 'app-knowledge',
  imports: [Source],
  template: `
    <section aria-labelledby="docs-title">
      <h2 id="docs-title">Documents</h2>
      <label for="file">Add a Markdown, PDF or Word file (up to {{ maxMb }} MB)</label>
      <input #file id="file" type="file" accept=".md,.pdf,.docx" [disabled]="uploading()" (change)="upload(file)">
      <p role="status">{{ note() }}</p>
      @if (uploadError()) { <p role="alert">{{ uploadError() }}</p> }
      @if (documents.error(); as e) { <p role="alert">{{ e.message }}</p> <button type="button" (click)="documents.reload()">Try again</button> }
      @if (documents.hasValue()) {
        <ul>
          @for (d of documents.value(); track d.file) { <li>{{ d.title }} <small>{{ d.kind ?? 'help page' }} · {{ d.passages }} passages · for {{ d.visibleTo }}</small></li> }
          @empty { <li>No documents yet. Add the first one.</li> }
        </ul>
      }
    </section>

    <section aria-labelledby="ask-title">
      <h2 id="ask-title">Ask your documents</h2>
      <form (submit)="$event.preventDefault(); ask(question.value)">
        <label for="question">Your question</label>
        <input #question id="question" maxlength="1000" autocomplete="off">
        <button type="submit" [attr.aria-disabled]="asking()">Ask</button>
      </form>
      <div role="status">
        @if (asking()) { <p class="hint">Reading the documents…</p> }
        @if (answer(); as a) { <p class="answer" [class.none]="a.outcome !== 'answered'">{{ a.text }}</p> }
      </div>
      @if (askError()) { <p role="alert">{{ askError() }}</p> }
      @if (answer()?.citations?.length) {
        <h3>Sources</h3>
        <ol>
          @for (c of answer()!.citations; track $index) {
            <li><button type="button" class="source" (click)="open(c, $event)">{{ c.title }}: {{ c.section }}</button><q>{{ c.quote }}</q></li>
          }
        </ol>
      }
      @if (opened(); as c) { <app-source [citation]="c" (closed)="close()" /> }
    </section>
  `,
  styles: `
    :host { display:grid; grid-template-columns:1fr 2fr; gap:24px; padding:24px; }
    section { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px; }
    h2 { margin:0 0 12px; font-size:16px; color:var(--violet); } h3 { font-size:14px; }
    label { display:block; margin-bottom:6px; font-size:14px; } small, .hint { color:var(--soft); } li { margin-bottom:8px; }
    #question { width:100%; box-sizing:border-box; background:var(--bg); color:var(--text); border:1px solid var(--field); border-radius:8px; padding:10px; font:inherit; }
    button { margin-top:10px; background:var(--main); color:#06101f; border:0; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; } button[aria-disabled=true] { opacity:.45; }
    .answer { font-size:18px; white-space:pre-wrap; } .none { color:var(--warn); } [role=alert] { color:var(--bad); }
    .source { background:none; color:var(--main); padding:0; margin:0; text-decoration:underline; } q { display:block; color:var(--soft); white-space:pre-line; }
    :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class Knowledge {
  private readonly api = inject(KnowledgeApi);
  private readonly injector = inject(Injector);
  protected readonly maxMb = MAX_MB;
  protected readonly documents = resource({ loader: () => this.api.documents() });
  protected readonly uploading = signal(false);
  protected readonly note = signal('');
  protected readonly uploadError = signal('');
  protected readonly asking = signal(false);
  protected readonly answer = signal<KnowledgeAnswer | null>(null);
  protected readonly askError = signal('');
  protected readonly opened = signal<Citation | null>(null);
  private readonly source = viewChild(Source);
  private openedFrom: HTMLElement | null = null;
  private running?: AbortController;

  protected async upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    this.uploadError.set(''); this.note.set('');
    // Only to save time. The server checks everything again, because a browser can be changed.
    if (file.size > MAX_MB * 1024 * 1024) { this.uploadError.set(`This file is too big. The limit is ${MAX_MB} MB.`); input.value = ''; return; }
    this.uploading.set(true); this.note.set(`Reading ${file.name}…`);
    try {
      const d = await this.api.upload(file);
      this.note.set(d.changed ? `${d.title}: ${d.passages} passages are ready.` : `${d.title}: nothing has changed.`);
      this.documents.reload();
    } catch (e) { this.note.set(''); this.uploadError.set((e as Error).message); }
    finally { this.uploading.set(false); input.value = ''; } // without this, the same file can't be chosen a second time
  }

  protected async ask(text: string) {
    const question = text.trim();
    if (!question || this.asking()) return;
    const run = (this.running = new AbortController());
    this.asking.set(true); this.askError.set(''); this.answer.set(null); this.opened.set(null);
    try { this.answer.set(await this.api.ask(question, run.signal)); }
    catch (e) { if (!run.signal.aborted) this.askError.set((e as Error).message); }
    finally { this.asking.set(false); }
  }

  protected open(c: Citation, event: Event) {
    this.openedFrom = event.currentTarget as HTMLElement;
    this.opened.set(c);
    afterNextRender(() => this.source()?.focus(), { injector: this.injector });
  }

  /** The keyboard goes back to where it was. */
  protected close() { this.opened.set(null); this.openedFrom?.focus(); }

  ngOnDestroy() { this.running?.abort(); }
}
