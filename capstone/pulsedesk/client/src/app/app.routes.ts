import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Auth } from './auth/auth';

export const PAGES = [
  { path: 'inbox', label: 'Inbox', needs: 'tickets:answer', load: () => import('./inbox/inbox').then((m) => m.Inbox) },
  { path: 'ask', label: 'Assistant', needs: 'help:read', load: () => import('./ask/ask').then((m) => m.Ask) },
  { path: 'tickets', label: 'Tickets', needs: 'handover:create', load: () => import('./tickets/tickets').then((m) => m.TicketsPage) },
  { path: 'orders', label: 'Orders', needs: 'orders:read', load: () => import('./orders/orders').then((m) => m.Orders) },
  { path: 'knowledge', label: 'Knowledge', needs: 'help:read', load: () => import('./knowledge/knowledge').then((m) => m.Knowledge) },
  { path: 'refunds', label: 'Refund requests', needs: 'refunds:approve', load: () => import('./approvals/approvals').then((m) => m.ApprovalsPage) },
  { path: 'usage', label: 'Usage', needs: 'usage:read', load: () => import('./usage/usage').then((m) => m.Usage) },
];

/** Comfort, and not protection: it saves people from an empty page. The protection is on the server. */
const signedIn = (needs?: string): CanActivateFn => async () => {
  const auth = inject(Auth), router = inject(Router);
  if (auth.me() === undefined) await auth.load();
  if (!auth.me()) return router.parseUrl('/sign-in');
  if (needs && auth.permissions().has(needs)) return true;
  return router.parseUrl(`/${PAGES.find((p) => auth.permissions().has(p.needs))?.path ?? 'sign-in'}`); // the first page that this person may use
};

export const routes: Routes = [
  { path: 'sign-in', title: 'Sign in · PulseDesk', loadComponent: () => import('./auth/sign-in').then((m) => m.SignIn) },
  ...PAGES.map((p) => ({ path: p.path, title: `${p.label} · PulseDesk`, canActivate: [signedIn(p.needs)], loadComponent: p.load })),
  { path: '**', canActivate: [signedIn()], children: [] },
];
