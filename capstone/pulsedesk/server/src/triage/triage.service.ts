import type { AiProvider, StructuredResult } from '../ai/contract.js';
import { renderPrompt } from '../prompts/registry.js';
import { TicketTriage } from './triage.schema.js';

/** A schema checks the shape. These rules check the meaning, so they live in code and not in the prompt. */
export function applyRules(ticket: string, t: TicketTriage): TicketTriage {
  return {
    ...t,
    needsHumanApproval: t.needsHumanApproval || t.refundRequested, // the model may add an approval, never remove one
    orderId: t.orderId && ticket.includes(t.orderId) ? t.orderId : null, // an ID that isn't in the ticket was made up
  };
}

export async function triageTicket(provider: AiProvider, ticketText: string): Promise<StructuredResult<TicketTriage> & { prompt: string }> {
  const ticket = ticketText.trim();
  if (ticket.length === 0 || ticket.length > 4000) throw new RangeError('Ticket text must be 1–4000 characters');
  const prompt = renderPrompt('ticket-triage', 2, { ticket });
  const r = await provider.generateStructured({
    instructions: prompt.instructions, input: prompt.input, schema: TicketTriage, schemaName: 'ticket_triage', maxOutputTokens: 1_000,
  }, AbortSignal.timeout(45_000));
  return { ...r, data: applyRules(ticket, r.data), prompt: prompt.ref };
}
