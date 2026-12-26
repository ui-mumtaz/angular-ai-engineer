import { Injectable, computed, signal } from '@angular/core';

export interface Me { name: string; can: string[] }

/** What the browser knows about the user: a name, and which buttons make sense. The session itself is in a cookie that no script can read. */
@Injectable({ providedIn: 'root' })
export class Auth {
  /** undefined: we haven't asked yet. null: nobody is signed in. */
  readonly me = signal<Me | null | undefined>(undefined);
  /** For showing and hiding. It protects nothing: the server checks every request again. */
  readonly permissions = computed(() => new Set(this.me()?.can));

  async load(): Promise<void> {
    const res = await fetch('/api/me').catch(() => undefined);
    this.me.set(res?.ok ? await res.json() : null);
  }

  /** Returns the sentence for the user, or nothing when it worked. */
  async signIn(email: string, password: string): Promise<string> {
    const res = await fetch('/api/sign-in', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }).catch(() => undefined);
    const body = await res?.json().catch(() => undefined);
    if (!res?.ok) return body?.message ?? "We can't reach the server. Please try again.";
    this.me.set(body);
    return '';
  }

  /** The next person at this computer must not find the old conversation: not in the storage, and not in the memory of the page. */
  async signOut(): Promise<string> {
    const res = await fetch('/api/sign-out', { method: 'POST' }).catch(() => undefined);
    if (!res?.ok) return 'You are still signed in. Please try again.'; // never say "signed out" when the session still works
    sessionStorage.clear();
    this.me.set(null);
    this.reload();
    return '';
  }
  reload() { location.assign(new URL('sign-in', document.baseURI)); /* the app may live in a folder */ }
}
