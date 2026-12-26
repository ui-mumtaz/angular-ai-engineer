import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';

const PAGES = fileURLToPath(new URL('../../../client/dist/client/browser/', import.meta.url));

/** The Angular app. The public demo uses it, too, for a visitor who has no room yet. */
export function pages(app: express.Express) {
  if (existsSync(PAGES)) {
    app.use(express.static(PAGES, { index: false, maxAge: '1h' }));
    app.get('/{*page}', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile('index.html', { root: PAGES }); }); // the router of Angular finds the page
  }
}
