import { DemoServer, firstState } from './demo-server';

const make = (who: string) => { const d = new DemoServer(firstState(), () => {}, async () => {}); d.signInAs(who); return d; };
const post = (d: DemoServer, path: string, body: unknown) => d.handle('POST', path, { body: JSON.stringify(body) });
const get = async (d: DemoServer, path: string) => (await d.handle('GET', path)).json();
async function ask(d: DemoServer, chat: string, question: string) {
  const text = await (await post(d, `/api/conversations/${chat}/questions`, { question, requestId: crypto.randomUUID() })).text();
  return JSON.parse(text.trim().split('\n\n').at(-1)!.slice(6)).message as { text: string; detail: any };
}
const chat = async (d: DemoServer) => (await (await post(d, '/api/conversations', { title: 'x' })).json()).id as string;

describe('the online demo', () => {
  it('answers from the help pages, and names the page', async () => {
    const d = make('anna'), c = await chat(d);
    for (const [q, part] of [['How long do I have to ask for a refund?', '14 days'], ['How much is an extra seat?', '12 USD'], ['Which plan includes API access?', 'Team plan'], ['When are you open?', '9:00'], ['I forgot my password', 'Reset password'], ['How long does an export take?', '24 hours']]) {
      const a = await ask(d, c, q); expect(a.text, q).toContain(part); expect(a.detail.pages.length).toBeGreaterThan(0);
    }
    expect((await ask(d, c, 'Do you sell bicycles?')).text).toContain("couldn't find");
  });
  it('a refund: the owner asks, a person decides, and only once', async () => {
    const d = make('anna'), c = await chat(d);
    expect((await ask(d, c, 'What is ORD-1042?')).text).toContain('60.00 USD');
    expect((await ask(d, c, 'Then please ask for a refund, we bought it twice.')).detail.status).toContain('waiting for a person');
    expect((await d.handle('GET', '/api/approvals')).status).toBe(403);
    d.signInAs('dana'); const r = (await get(d, '/api/approvals')).find((x: any) => x.orderId === 'ORD-1042');
    const yes = { decision: 'approve', note: '', amountCents: r.amountCents };
    expect((await post(d, `/api/approvals/${r.id}/decision`, yes)).status).toBe(200); expect((await post(d, `/api/approvals/${r.id}/decision`, yes)).status).toBe(409);
    d.signInAs('anna'); expect((await get(d, '/api/orders')).find((o: any) => o.id === 'ORD-1042').status).toBe('refunded');
  });
  it('Ben gets the rule and no request, and Cara gets nothing from Anna', async () => {
    const d = make('ben'); expect((await ask(d, await chat(d), 'Please ask for a refund of ORD-1042.')).text).toContain('Only the owner');
    expect((await post(d, '/api/refund-requests', { orderId: 'ORD-1042', reason: 'x' })).status).toBe(403);
    d.signInAs('cara'); expect((await ask(d, await chat(d), 'What is ORD-1042?')).text).toContain("can't find");
    d.signInAs('dana'); expect(await get(d, '/api/approvals')).toHaveLength(1);
  });
  it('a ticket goes to our team and back, and the customer never sees the words of the model', async () => {
    const d = make('ben'); await post(d, '/api/tickets', { text: 'How do I invite a colleague?' });
    d.signInAs('dana'); const t = (await get(d, '/api/inbox')).find((x: any) => x.text.includes('invite'));
    const draft = await (await post(d, `/api/tickets/${t.id}/draft`, {})).json(); expect(draft.text).toContain('7 days');
    await post(d, `/api/tickets/${t.id}/replies`, { text: draft.text, requestId: '1', usedDraft: true });
    d.signInAs('ben'); const mine = (await get(d, '/api/tickets')).find((x: any) => x.id === t.id); expect(mine.status).toBe('answered'); expect(mine.sentiment).toBeUndefined();
  });
  it('without a person, everything is closed', async () => {
    const d = make('nobody'); for (const p of ['me', 'orders', 'inbox', 'usage', 'documents', 'conversations']) expect((await d.handle('GET', `/api/${p}`)).status).toBe(401);
  });
});
