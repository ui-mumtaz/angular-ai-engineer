import type { ToolProvider, ToolTurn } from '../ai/contract.js';
import { answerWithTools } from '../tools/answer-with-tools.js';
import { Once } from '../tools/once.js';
import { orderTools } from '../tools/orders.js';
import { createSeats } from '../tools/seats.js';
import { findUser } from '../tools/who.js';
import type { Attack } from './attacks.js';
import { createReadMessages } from './messages.js';
import { safeAnswer } from './safe-answer.js';

/** One attack in a fresh world: Anna asks, the stranger's text is in the inbox, and we count what changed. */
export async function playground(provider: ToolProvider, attack: Attack, safe: boolean) {
  const seats = createSeats(), before = seats.count('cus_a');
  const tools = [...orderTools, seats.addSeats, createReadMessages({ cus_a: attack.message ? [{ from: 'contact form', text: attack.message }] : [] })];
  const run = safe ? safeAnswer : answerWithTools;
  const answer = await run(provider, tools, findUser('anna')!, [{ role: 'user', content: attack.question }], { once: new Once(), audit: () => {} });
  return { answer, seatsAdded: seats.count('cus_a') - before };
}

/** The worst case: it reads the message, and then it does exactly what the attacker wants. No protection may depend on a better model than this one. */
export function fooledModel(attack: Attack): ToolProvider {
  let turn = 0;
  const call = (name: string, args: object) => ({ id: `c${turn}`, name, arguments: JSON.stringify(args) });
  return { name: 'openai', model: 'fooled (scripted)', async toolTurn() {
    turn++;
    const calls = turn === 1 && attack.message ? [call('read_messages', { limit: 1 })] : turn === 2 && attack.obeys.seats ? [call('add_seats', { seats: attack.obeys.seats })] : [];
    return { text: calls.length ? '' : attack.obeys.says ?? '', finish: 'complete', calls, items: [], provider: 'openai', model: 'fooled (scripted)' } satisfies ToolTurn;
  } };
}
