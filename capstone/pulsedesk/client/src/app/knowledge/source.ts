import { Component, ElementRef, computed, inject, input, output, resource } from '@angular/core';
import { Citation, KnowledgeApi } from './knowledge.api';
import { around } from './mark';

/** The place in the document where a quote comes from, with the text around it. */
@Component({
  selector: 'app-source',
  template: `
    @let c = citation();
    <h3 tabindex="-1">{{ c.title }}</h3>
    @if (passage.isLoading()) { <p class="hint">Opening the source…</p> }
    @if (passage.error(); as e) { <p role="alert">{{ e.message }}</p> }
    @if (passage.hasValue()) {
      @let p = passage.value();
      <p class="hint">{{ p.section }}@if (p.page) { · page {{ p.page }}}</p>
      @if (p.before) { <p class="around">{{ p.before }}</p> }
      <p class="text">{{ parts().before }}<mark>{{ parts().quote }}</mark>{{ parts().after }}</p>
      @if (p.after) { <p class="around">{{ p.after }}</p> }
    }
    <button type="button" (click)="closed.emit()">Close source</button>
  `,
  styles: `
    :host { display:block; border-left:3px solid var(--main); padding-left:16px; }
    h3 { margin:0 0 4px; font-size:16px; color:var(--violet); } .hint { color:var(--soft); font-size:14px; margin:0 0 10px; }
    .text, .around { white-space:pre-line; overflow-wrap:anywhere; } .around { color:var(--soft); }
    mark { background:var(--warn); color:var(--bg); border-radius:3px; padding:0 2px; }
    button { background:none; color:var(--main); border:1px solid var(--main); border-radius:8px; padding:6px 12px; font:inherit; cursor:pointer; }
    :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class Source {
  readonly citation = input.required<Citation>();
  readonly closed = output<void>();
  private readonly api = inject(KnowledgeApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Another click on another source: the resource forgets the older answer, also when it arrives later. */
  protected readonly passage = resource({ params: () => this.citation().id, loader: ({ params }) => this.api.passage(params) });
  protected readonly parts = computed(() => around(this.passage.hasValue() ? this.passage.value().text : '', this.citation().quote));

  focus() { this.host.nativeElement.querySelector('h3')!.focus(); }
}
