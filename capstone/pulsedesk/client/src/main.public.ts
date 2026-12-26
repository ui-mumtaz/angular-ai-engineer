import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

/** For the public server with real AI (ng build --configuration production,public). The normal build starts with main.ts and knows nothing about this. */
const PEOPLE = [['anna', 'Anna, owner of a customer'], ['ben', 'Ben, member, same company'], ['cara', 'Cara, owner, other company'], ['dana', 'Dana, support team'], ['eli', 'Eli, admin']] as const;

function bar() {
  const el = document.createElement('aside'), text = document.createElement('p'), row = document.createElement('div'), status = document.createElement('p');
  el.className = 'demo-bar'; el.setAttribute('aria-label', 'About this demo'); status.setAttribute('role', 'status');
  text.textContent = 'Public demo with real AI and invented data. You get your own copy, and it is deleted after 2 hours without use, or after one day. Your questions go to OpenAI, so please don\'t write anything private. Look at it as:';
  const send = async (path: string, body?: object) => {
    for (const b of row.querySelectorAll('button')) b.disabled = true;
    status.textContent = 'One moment, we are preparing your copy…';
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) }).catch(() => undefined);
    if (res?.ok) { sessionStorage.clear(); location.assign(document.baseURI); return; }
    status.textContent = (await res?.json().catch(() => undefined))?.message ?? "We can't reach the server. Please try again.";
    for (const b of row.querySelectorAll('button')) b.disabled = false;
  };
  const button = (label: string, click: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'quiet'; b.textContent = label; b.addEventListener('click', click); row.append(b); };
  for (const [person, label] of PEOPLE) button(label, () => void send('/api/demo/as', { person }));
  button('Start over', () => void send('/api/demo/reset'));
  const link = document.createElement('a'); link.href = 'https://github.com/ui-mumtaz/angular-ai-engineer/tree/main/capstone/pulsedesk'; link.textContent = 'The code'; row.append(link);
  el.append(text, row, status); document.body.prepend(el);
  void fetch('/api/demo').then((r) => r.json()).then((d) => { if (!d.assistantHasBudget) status.textContent = 'The AI has used up its budget for today. Orders, tickets and refunds still work, and the assistant is back tomorrow.'; }).catch(() => {});
}
bar();
bootstrapApplication(App, appConfig).catch((err) => console.error(err));
