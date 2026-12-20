import type { AiProvider } from '../ai/contract.js';
import { TicketTriage, TRIAGE_INSTRUCTIONS } from './triage.schema.js';

export async function triageTicket(provider: AiProvider, ticketText: string) {
  const text = ticketText.trim();
  if (text.length === 0 || text.length > 4000) throw new RangeError('Ticket text must be 1–4000 characters');
  return provider.generateStructured({
    instructions: TRIAGE_INSTRUCTIONS,
    input: text,
    schema: TicketTriage,
    schemaName: 'ticket_triage',
  });
}
