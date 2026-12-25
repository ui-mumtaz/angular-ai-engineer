import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { AddressInfo } from 'node:net';
import type { AiProvider, StructuredRequest, TextRequest } from '../ai/contract.js';
import { claudeInput, openAiInput } from '../ai/media.js';
import { fakeClaude, says } from '../tools/fake-claude.js';
import { findUser } from '../tools/who.js';
import { ImageError, MAX_BYTES, checkImage } from './image-file.js';
import { checkReading, readScreen, type ScreenReading } from './screen.js';
import { TicketDesk } from './tickets.js';
import { visionRouter } from './vision.router.js';

const anna = findUser('anna')!, ben = findUser('ben')!;
/** Only the header of a PNG: enough for our check, and nobody has to store a picture for it. */
function png(width = 800, height = 600) {
  const b = Buffer.alloc(33); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(width, 16); b.writeUInt32BE(height, 20);
  return b;
}
const reading = (over: Partial<ScreenReading> = {}): ScreenReading => ({ kind: 'error_screen', readable: 'clear', errorCode: 'E3086', errorMessage: 'Upload failed. The connection was lost.', page: 'Files', orderId: null, privateData: [], ...over });
const never = async () => false;
const code = (f: () => unknown) => { try { f(); } catch (e) { return (e as ImageError).code; } return 'ok'; };

test('the content of a file decides what it is, not its name', () => {
  assert.deepEqual([checkImage(png()).type, checkImage(png()).width], ['image/png', 800]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 2, 88, 3, 32, 1, 0, 0, 0]);
  assert.deepEqual([checkImage(jpeg).type, checkImage(jpeg).width, checkImage(jpeg).height], ['image/jpeg', 800, 600]);
  assert.equal(code(() => checkImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))), 'not_an_image');
  assert.equal(code(() => checkImage(Buffer.from('MZ this is a program'))), 'not_an_image');
});

test('limits come before the model: empty, too heavy, too large, too small', () => {
  assert.equal(code(() => checkImage(Buffer.alloc(0))), 'empty');
  assert.equal(code(() => checkImage(Buffer.alloc(MAX_BYTES + 1))), 'too_big');
  assert.equal(code(() => checkImage(png(40_000, 40_000))), 'too_many_pixels');
  assert.equal(code(() => checkImage(png(800, 20))), 'too_small');
  assert.equal(code(() => checkImage(png(0, 0))), 'broken');
});

test('a known code with its own message is sure, and our list decides the category', async () => {
  const d = await checkReading(reading(), never);
  assert.deepEqual([d.outcome, d.code, d.category, d.priority], ['draft', { value: 'E3086', sure: true }, 'bug', 'medium']);
  assert.match(d.help!, /connection/);
});

test('one wrong digit gives another real code, and the message next to it reveals that', async () => {
  const d = await checkReading(reading({ errorCode: 'E3085' }), never);
  assert.deepEqual(d.code, { value: 'E3085', sure: false, why: 'message_does_not_fit' });
  assert.equal(d.help, undefined); // no advice for an error that we are not sure about
});

test('an unknown code and an unclear picture go to a person', async () => {
  assert.equal((await checkReading(reading({ errorCode: 'E9914', errorMessage: 'This project could not be opened.' }), never)).code!.why, 'unknown_code');
  assert.equal((await checkReading(reading({ readable: 'partly' }), never)).code!.why, 'picture_unclear');
  assert.equal((await checkReading(reading({ readable: 'no' }), never)).outcome, 'ask_again');
  assert.equal((await checkReading(reading({ kind: 'other_screen', readable: 'partly', errorCode: null, errorMessage: null }), never)).outcome, 'ask_again'); // blurred is not the same as fine
  assert.equal((await checkReading(reading({ kind: 'not_a_screen' }), never)).outcome, 'no_error');
  assert.equal((await checkReading(reading({ errorCode: null, errorMessage: null }), never)).outcome, 'no_error');
});

test("an order number from a picture counts only if it is this customer's order", async () => {
  const mine = async (id: string) => id === 'ORD-1042';
  assert.equal((await checkReading(reading({ orderId: 'ORD-1042' }), mine)).orderId, 'ORD-1042');
  assert.equal((await checkReading(reading({ orderId: 'ORD-1040' }), mine)).orderId, undefined);
  assert.equal((await checkReading(reading({ orderId: 'ORD-1042; drop' }), async () => true)).orderId, undefined);
});

test('a draft belongs to one person, becomes one ticket, and gets old', async () => {
  let now = 0; const desk = new TicketDesk(() => now), d = await checkReading(reading({ errorCode: 'E3085' }), never);
  const id = desk.keep(anna, d);
  assert.equal(desk.send(ben, id, { code: 'E3085', note: '' }), undefined);
  assert.deepEqual([desk.send(anna, id, { code: 'E7120', note: 'x' })!.category, desk.tickets[0]!.changedByPerson], ['billing', true]);
  assert.equal(desk.send(anna, id, { code: 'E7120', note: 'x' }), undefined);
  const late = desk.keep(anna, d); now = 31 * 60_000;
  assert.equal(desk.send(anna, late, { note: '' }), undefined);
});

test('both providers get the picture first and the question after it; without a picture nothing changes', () => {
  const req: TextRequest = { instructions: 'i', input: 'question', maxOutputTokens: 10 };
  assert.equal(openAiInput(req), 'question'); assert.equal(claudeInput(req), 'question');
  const withPicture = { ...req, media: [{ type: 'image/png' as const, data: png(), detail: 'low' as const }] };
  const o = (openAiInput(withPicture) as any)[0].content, c = claudeInput(withPicture) as any;
  assert.deepEqual([o[0].type, o[0].detail, o[1].text], ['input_image', 'low', 'question']);
  assert.ok(o[0].image_url.startsWith('data:image/png;base64,iVBOR'));
  assert.deepEqual([c[0].source.media_type, c[1].text], ['image/png', 'question']);
});

test('the same reading works with Claude (simulated)', async () => {
  const { sent, provider } = fakeClaude([{ content: [says(JSON.stringify(reading()))] }]);
  assert.equal((await readScreen(provider, checkImage(png()))).reading.errorCode, 'E3086');
  assert.equal(sent[0]!.messages[0].content[0].type, 'image');
});

test('over HTTP: read, correct, send; and a bad file never reaches the model', async () => {
  let calls = 0; const seen: StructuredRequest<any>[] = [];
  const provider = { name: 'openai', model: 'fake', generateStructured: async (r: StructuredRequest<any>) => { calls++; seen.push(r); return { data: reading({ errorCode: 'E3085', orderId: 'ORD-1040' }), provider: 'openai', model: 'fake' }; } } as unknown as AiProvider;
  const server = express().use('/api/vision', visionRouter(provider, () => anna)).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${(server.address() as AddressInfo).port}/api/vision`;
  const post = (body: Uint8Array) => fetch(`${base}/read`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: new Uint8Array(body) });
  const send = (body: object) => fetch(`${base}/tickets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  try {
    assert.equal((await post(Buffer.from('MZ this is a program'))).status, 400);
    assert.equal((await post(Buffer.alloc(MAX_BYTES + 1))).status, 413);
    assert.equal(calls, 0);
    const draft = await (await post(png())).json() as any;
    assert.deepEqual([draft.code.sure, draft.orderId], [false, undefined]); // ORD-1040 belongs to another customer
    assert.equal((await send({ draftId: draft.draftId, code: 'E3086', note: '', priority: 'high' })).status, 400); // nobody sets a priority from outside
    const res = await send({ draftId: draft.draftId, code: 'E3086', note: 'since this morning' });
    assert.deepEqual([res.status, await res.json()], [201, { id: 'T-1', category: 'bug', priority: 'medium' }]);
    assert.equal((await send({ draftId: draft.draftId, code: 'E3086', note: '' })).status, 404);
  } finally { server.close(); }
});
