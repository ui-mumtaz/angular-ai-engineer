import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './auth/auth';
import { PAGES } from './app.routes';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <a class="skip" href="#main">Skip to the content</a>
    <header>
      <strong>PulseDesk <span>AI</span></strong>
      @if (auth.me(); as me) {
        <nav aria-label="Pages">
          @for (p of pages(); track p.path) { <a [routerLink]="'/' + p.path" routerLinkActive="on" ariaCurrentWhenActive="page">{{ p.label }}</a> }
        </nav>
        <div class="row"><span>{{ me.name }}</span><button type="button" class="quiet" (click)="signOut()">Sign out</button></div>
      }
    </header>
    <p role="alert" class="page">{{ problem() }}</p>
    <main id="main" tabindex="-1"><router-outlet /></main>
  `,
  styles: `
    header { display:flex; gap:20px; align-items:center; padding:12px 24px; border-bottom:1px solid var(--line); flex-wrap:wrap; } header span { color:var(--violet); }
    nav { display:flex; gap:16px; margin-right:auto; flex-wrap:wrap; } nav a { text-decoration:none; color:var(--soft); padding:4px 0; } nav a.on { color:var(--text); border-bottom:2px solid var(--main); }
    [role=alert]:empty { display:none; } main:focus { outline:none; }
    .skip { position:absolute; left:-999px; } .skip:focus { left:12px; top:12px; background:var(--bg); padding:8px; }
  `,
})
export class App {
  protected readonly auth = inject(Auth);
  protected readonly problem = signal('');
  /** Only what this person can use. The server decides again for every request. */
  protected readonly pages = computed(() => PAGES.filter((p) => this.auth.permissions().has(p.needs)));
  protected async signOut() { this.problem.set(await this.auth.signOut()); }
}
