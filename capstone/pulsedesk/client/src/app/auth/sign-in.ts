import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from './auth';

@Component({
  selector: 'app-sign-in',
  template: `
    <h1>Sign in</h1>
    <form (submit)="$event.preventDefault(); send(email.value, password.value)">
      <label for="email">Email address</label>
      <input #email id="email" type="email" autocomplete="username" required />
      <label for="password">Password</label>
      <input #password id="password" type="password" autocomplete="current-password" required />
      <button type="submit" [attr.aria-disabled]="busy()">{{ busy() ? 'Checking…' : 'Sign in' }}</button>
      <p role="alert">{{ error() }}</p>
    </form>
  `,
  styles: `
    :host { display:block; max-width:380px; margin:48px auto; background:var(--card); border:1px solid var(--line); border-radius:12px; padding:24px; }
    h1 { margin:0 0 16px; font-size:20px; } label { display:block; margin:12px 0 6px; font-size:14px; }
    input { width:100%; box-sizing:border-box; background:var(--bg); color:var(--text); border:1px solid var(--field); border-radius:8px; padding:10px; font:inherit; }
    button { margin-top:16px; background:var(--main); color:#06101f; border:0; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; } button[aria-disabled=true] { opacity:.45; }
    p { color:var(--bad); min-height:1.4em; margin:12px 0 0; } :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class SignIn {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('password');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected async send(email: string, password: string) {
    if (this.busy()) return;
    this.busy.set(true); this.error.set('');
    this.error.set(await this.auth.signIn(email, password));
    this.busy.set(false);
    if (!this.error()) { await this.router.navigateByUrl('/'); return; }
    this.field().nativeElement.value = ''; // the email address stays, the password is typed again
    this.field().nativeElement.focus();
  }
}
