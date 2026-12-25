import { Routes } from '@angular/router';

/** The desk with triage and chat is the start page, and it lives in app.ts. Every other page is loaded when somebody opens it. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', children: [] },
  { path: 'knowledge', title: 'Knowledge', loadComponent: () => import('./knowledge/knowledge').then((m) => m.Knowledge) },
];
