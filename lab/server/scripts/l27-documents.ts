/** Makes the demo document of lesson 27: four pages, and only two of them have real text. Everything in it is invented. Usage: npx tsx scripts/l27-documents.ts */
import { readFile, rm } from 'node:fs/promises';
import { pdf, picture } from './edge.js';

const dir = new URL('../../media/l27/', import.meta.url), W = 1240, H = 1754; // A4 with 150 dots per inch
const paper = (inside: string, css = '') => `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#d9d6cf;overflow:hidden} .p{position:absolute;left:14px;top:12px;width:${W - 28}px;height:${H - 24}px;box-sizing:border-box;padding:120px 110px;background:#f7f4ec;color:#26241f;font:25px/1.55 Georgia,serif;transform:rotate(.9deg)}
h1{font-size:38px} table{border-collapse:collapse;width:100%;margin:26px 0} td,th{border:1px solid #6d685d;padding:12px 16px;text-align:left} td:nth-child(n+2),th:nth-child(n+2){text-align:right}
.hand{font:34px "Segoe Print","Comic Sans MS",cursive;color:#23408f;transform:rotate(-2deg);margin-top:40px} .stain{position:absolute;border-radius:50%;background:radial-gradient(#5a4632 55%,#5a4632cc 75%,#5a463200)} ${css}</style><div class="p">${inside}</div>`;

const prices = paper(`<h1>Price list</h1><p>For Example Bakery, offer number DW-2071</p><table>
<tr><th>Item<th>Quantity<th>Price each<th>Total<tr><td>Team plan, 1 year<td>1<td>480.00<td>480.00<tr><td>Extra seats, 1 year<td>3<td>144.00<td>432.00
<tr><td>Data import<td>1<td>265.00<td>265.00<tr><td>Training, half a day<td>2<td>190.00<td>380.00<tr><th>Sum in USD<th><th><th>1,557.00</table>
<p>All prices are without tax. Payment is due within 21 days after the invoice.</p><p class="hand">Training on January 19, 9:30.<br>Please call Ms. Example first!</p>`, 'body{filter:grayscale(.3) blur(.5px)}');
const terms = paper(`<h1>End of the agreement</h1><p>The agreement runs for 12 months. After that, it continues for another 12 months, unless one side ends it in writing.</p>
<p>A notice must arrive at least <span id="n">45</span> days before the end of the 12 months.</p><p>After the end, the customer can download all data for 60 days. Then we delete it.</p>
<p>Unused training can be moved once, but it is not paid back.</p><div class="stain" style="left:409px;top:324px;width:62px;height:52px"></div>`, 'body{filter:grayscale(.5) blur(.9px) contrast(.8)}');
const months = [['Jul', 4], ['Aug', 6], ['Sep', 3], ['Oct', 11], ['Nov', 5], ['Dec', 2]] as const;
const chart = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#fff;font:20px "Segoe UI",sans-serif}</style><svg width="900" height="470">${[0, 5, 10].map((v) => `<line x1="70" x2="870" y1="${400 - v * 30}" y2="${400 - v * 30}" stroke="#ccc"/><text x="30" y="${407 - v * 30}">${v}</text>`).join('')}
${months.map(([m, v], i) => `<rect x="${100 + i * 128}" y="${400 - v * 30}" width="74" height="${v * 30}" fill="#3a6ea5"/><text x="${118 + i * 128}" y="432">${m}</text>`).join('')}<text x="270" y="30">Support requests per month</text></svg>`;

await picture(prices, new URL('scan-prices.png', dir), W, H);
await picture(terms, new URL('scan-terms.png', dir), W, H);
await picture(chart, new URL('chart.png', dir), 900, 470);
const img = async (name: string) => `data:image/png;base64,${(await readFile(new URL(name, dir))).toString('base64')}`;
await pdf(`<!doctype html><meta charset="utf-8"><title>Agreement</title><style>@page{size:A4;margin:0} body{margin:0;font:12.5pt/1.55 "Segoe UI",sans-serif} section{height:296mm;box-sizing:border-box;padding:24mm;page-break-after:always;overflow:hidden} section:last-child{page-break-after:auto} .scan{padding:0} .scan img{width:210mm;height:296mm;display:block}</style>
<section><h1>Service agreement</h1><p>Between Demo Workspace and Example Bakery.</p><p>The agreement starts on February 1, 2027.</p><p>It includes the Team plan with 25 seats and 100 GB of storage. The prices are on page 2.</p><p>Support answers on working days within 8 hours.</p></section>
<section class="scan"><img src="${await img('scan-prices.png')}"></section>
<section><h1>Your last six months</h1><p>We plan the support with these numbers. If your team grows, please tell us early.</p><img style="width:160mm" src="${await img('chart.png')}"></section>
<section class="scan"><img src="${await img('scan-terms.png')}"></section>`, new URL('agreement.pdf', dir));
await rm(new URL('chart.png', dir), { force: true });
console.log('agreement.pdf, 4 pages');
