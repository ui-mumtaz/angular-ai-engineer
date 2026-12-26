import { DecimalPipe } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import { Api } from '../api';

interface Line { name: string; calls: number; usd: number; unknown: number; failed: number; seconds: number | null }
interface Report { days: number; total: number; byFeature: Line[]; byCustomer: Line[]; helpful: { yes: number; no: number }; drafts: { replies: number; fromDraft: number } }

@Component({
  selector: 'app-usage',
  imports: [DecimalPipe],
  host: { class: 'page' },
  template: `
    <h1>Usage</h1>
    @if (report.error(); as e) { <p role="alert">{{ e.message }}</p> }
    @if (report.hasValue()) {
      @let r = report.value();
      <p>{{ r.total | number: '1.4-4' }} USD in the last {{ r.days }} days. Helpful answers: {{ r.helpful.yes }} yes, {{ r.helpful.no }} no. {{ r.drafts.fromDraft }} of {{ r.drafts.replies }} answers of our team started as a suggestion.</p>
      @for (t of [{ title: 'By feature', lines: r.byFeature }, { title: 'By customer', lines: r.byCustomer }]; track t.title) {
        <table class="card"><caption>{{ t.title }}</caption>
          <thead><tr><th scope="col">Name</th><th scope="col">Calls</th><th scope="col">USD</th><th scope="col">Typical seconds</th><th scope="col">Failed</th><th scope="col">Without a bill</th></tr></thead>
          <tbody>@for (l of t.lines; track l.name) { <tr><th scope="row">{{ l.name }}</th><td>{{ l.calls }}</td><td>{{ l.usd | number: '1.5-5' }}</td><td>{{ l.seconds | number: '1.1-1' }}</td><td>{{ l.failed }}</td><td>{{ l.unknown }}</td></tr> }</tbody>
        </table>
      }
    }
  `,
  styles: `table { border-collapse:collapse; display:table; width:100%; } caption { text-align:left; color:var(--violet); padding-bottom:8px; } th, td { text-align:right; padding:8px 12px; border-bottom:1px solid var(--line); font-weight:400; } th:first-child { text-align:left; } thead th { color:var(--soft); font-size:14px; }`,
})
export class Usage {
  private readonly api = inject(Api);
  protected readonly report = resource({ loader: () => this.api.get<Report>('/usage') });
}
