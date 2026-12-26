import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { DemoServer, PEOPLE, firstState } from './demo/demo-server';

/** Only for the public demo (ng build --configuration production,demo). The normal build starts with main.ts and knows nothing about this. */
const KEY = 'pulsedesk-demo.v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? firstState(); } catch { return firstState(); } };
const server = new DemoServer(load(), (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: then it only lives until the page is closed */ } });

const network = window.fetch.bind(window);
window.fetch = async (input, init) => (typeof input === 'string' && input.startsWith('/api/') ? server.handle(init?.method ?? 'GET', input, init) : network(input, init));

function bar() {
  const el = document.createElement('aside'), text = document.createElement('p'), row = document.createElement('div');
  el.className = 'demo-bar'; el.setAttribute('aria-label', 'About this demo');
  text.textContent = 'Online demo with invented data. It runs only in your browser: no server and no AI model. The answers are put together from the help pages. Look at it as:';
  const button = (label: string, click: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'quiet'; b.textContent = label; b.addEventListener('click', click); row.append(b); };
  for (const p of PEOPLE) button(`${p.name}, ${p.role}`, () => { server.signInAs(p.id); sessionStorage.clear(); location.assign(document.baseURI); });
  button('Start over', () => { localStorage.removeItem(KEY); sessionStorage.clear(); location.assign(document.baseURI); });
  const real = document.createElement('a'); real.href = 'https://pulsedesk-ai-demo.onrender.com/'; real.textContent = 'Try it with real AI (it may need a minute to wake up)'; row.append(real);
  const link = document.createElement('a'); link.href = 'https://github.com/ui-mumtaz/angular-ai-engineer/tree/main/capstone/pulsedesk'; link.textContent = 'The code'; row.append(link);
  el.append(text, row); document.body.prepend(el);
}
bar();
bootstrapApplication(App, appConfig).catch((err) => console.error(err));
