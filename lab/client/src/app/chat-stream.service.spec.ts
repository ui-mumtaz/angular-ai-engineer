import { firstValueFrom, toArray } from 'rxjs';
import { ChatMessage, ChatStreamService } from './chat-stream.service';

const talk = (n: number): ChatMessage[] => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `${i}` }));
const frames = (...events: object[]) => events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('');

describe('what the browser says when the network fails', () => {
  const original = globalThis.fetch;
  afterEach(() => { globalThis.fetch = original; });
  const run = (answer: () => Promise<Response>, n = 1) => {
    const bodies: { messages: ChatMessage[] }[] = [];
    globalThis.fetch = ((_: string, init: RequestInit) => { bodies.push(JSON.parse(String(init.body))); return answer(); }) as typeof fetch;
    return firstValueFrom(new ChatStreamService().stream(talk(n)).pipe(toArray())).then((events) => ({ events, sent: bodies[0].messages }));
  };

  it('tells "never reached" from "lost in the middle"', async () => {
    const codes = async (answer: () => Promise<Response>) => (await run(answer)).events.map((e) => (e.type === 'error' ? e.code : e.type));
    expect(await codes(() => Promise.reject(new TypeError('Failed to fetch')))).toEqual(['unreachable']);
    expect(await codes(async () => new Response('<h1>502</h1>', { status: 502 }))).toEqual(['unreachable']); // a proxy's own page
    expect(await codes(async () => new Response('{"code":"busy","message":"m","retryable":true}', { status: 503 }))).toEqual(['busy']);
    expect(await codes(async () => new Response(frames({ type: 'delta', text: 'Half' })))).toEqual(['delta', 'lost']);
  });

  it('sends the newest 40 messages, and says that older ones are missing', async () => {
    const done = async () => new Response(frames({ type: 'done', finish: 'complete' }));
    const long = await run(done, 45);
    expect(long.sent.length).toBe(40);
    expect(long.sent.at(-1)!.content).toBe('44');
    expect(long.events).toEqual([{ type: 'done', finish: 'complete', trimmed: true }]);
    expect((await run(done, 39)).events).toEqual([{ type: 'done', finish: 'complete' }]);
  });
});
