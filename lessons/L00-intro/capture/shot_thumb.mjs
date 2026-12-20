import puppeteer from 'puppeteer-core';
const [,, src, out] = process.argv;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
await p.goto(src, { waitUntil: 'load', timeout: 60000 });
await Promise.race([p.evaluate(() => document.fonts.ready), new Promise(r => setTimeout(r, 8000))]); console.log('fonts', await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + f.weight).join(',')));
await p.screenshot({ path: out });
await b.close();
