import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { Auth } from './auth';
import { SignIn } from './sign-in';

const reply = (status: number, body: unknown) => vi.fn(async () => new Response(status === 204 ? null : JSON.stringify(body), { status }));
const anna = { name: 'Anna', can: ['orders:read'] };

describe('signing in and out', () => {
  let fixture: ComponentFixture<SignIn>, el: HTMLElement, went: string[], auth: Auth;
  beforeEach(async () => {
    went = [];
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: { navigateByUrl: async (u: string) => went.push(u) } }] });
    auth = TestBed.inject(Auth); vi.spyOn(auth, 'reload').mockImplementation(() => {});
    fixture = TestBed.createComponent(SignIn); el = fixture.nativeElement; document.body.append(el); await fixture.whenStable();
  });
  afterEach(() => { vi.unstubAllGlobals(); el.remove(); });
  const input = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;
  const send = async () => { input('email').value = 'anna@alpine.example'; input('password').value = 'demo'; el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })); await vi.waitFor(() => expect(el.textContent).not.toContain('Checking')); await fixture.whenStable(); };

  it('goes to the start page, and knows the name and the permissions', async () => {
    vi.stubGlobal('fetch', reply(200, anna)); await send();
    expect(went).toEqual(['/']); expect(auth.me()).toEqual(anna); expect(auth.permissions().has('orders:read')).toBe(true);
  });
  it('a wrong password: shows the sentence, keeps the address, clears the password and puts the focus there', async () => {
    vi.stubGlobal('fetch', reply(401, { message: 'The email address or the password is wrong.' })); await send();
    expect(el.querySelector('[role=alert]')!.textContent).toContain('is wrong');
    expect([input('email').value, input('password').value]).toEqual(['anna@alpine.example', '']);
    expect(document.activeElement).toBe(input('password')); expect(went).toEqual([]);
  });
  it('signing out removes the saved conversation', async () => {
    sessionStorage.setItem('support-chat.v1', '[]'); vi.stubGlobal('fetch', reply(204, null));
    expect(await auth.signOut()).toBe(''); expect(sessionStorage.length).toBe(0); expect(auth.me()).toBeNull();
  });
  it('never says "signed out" when the server did not do it', async () => {
    auth.me.set(anna); vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    expect(await auth.signOut()).toContain('still signed in'); expect(auth.me()).toEqual(anna);
  });
});
