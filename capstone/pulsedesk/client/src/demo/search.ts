export interface Section { id: string; file: string; title: string; section: string; text: string }

/** One section per heading, like the passages of the real server. */
export function sections(file: string, markdown: string): Section[] {
  const title = /^# (.+)$/m.exec(markdown)?.[1].trim() ?? file.replace(/\.md$/i, '');
  return markdown.split(/^## /m).slice(1).map((part, i) => {
    const [head, ...rest] = part.split('\n');
    return { id: `${file}#${i}`, file, title, section: head.trim(), text: rest.join('\n').trim() };
  }).filter((s) => s.text);
}

const SMALL = new Set('a an and are as ask at be by can do does for from get have how i if in is it its long many me much my of on or our please that the their them there they this to was we what when where which who will with you your'.split(' '));
const SAME: Record<string, string> = { refunded: 'refund', login: 'sign', signin: 'sign', price: 'cost', codes: 'phone', invoice: 'receipt', leave: 'cancel', user: 'member', colleague: 'member', teammate: 'member', hour: 'hours', person: 'support' };
const words = (text: string) => (text.toLowerCase().replace(/money back/g, 'refund').replace(/how (much|expensive)/g, 'cost usd').match(/[a-z0-9]+/g) ?? []).filter((w) => !SMALL.has(w))
  .map((w) => SAME[w] ?? w).map((w) => { const s = w.replace(/(ing|ed|es|s)$/, ''); return SAME[s] ?? (s.length > 2 ? s : w); });

/** Compares words. It is not the search of the real server, which also compares meaning. */
export function search(all: Section[], question: string, limit = 2): Section[] {
  const asked = [...new Set(words(question))], bags = all.map((s) => ({ s, head: words(`${s.title} ${s.section}`), body: words(s.text) }));
  const duration = /how (long|soon)|until when/i.test(question) ? /\d+( to \d+)? (working )?(hours|days|minutes)/ : null; // "how long" prefers a section with a time in it
  const rare = (w: string) => Math.log(1 + all.length / (1 + bags.filter((b) => b.head.includes(w) || b.body.includes(w)).length));
  const scored = bags.map((b) => ({ s: b.s, score: asked.reduce((n, w) => n + rare(w) * ((b.head.includes(w) ? 1.5 : 0) + (b.body.includes(w) ? 1 : 0)), 0) * (duration?.test(b.s.text) ? 1.8 : 1) })).sort((x, y) => y.score - x.score);
  const best = scored[0]?.score ?? 0;
  return best < 1.8 ? [] : scored.filter((x) => x.score >= best * 0.75).slice(0, limit).map((x) => x.s);
}
