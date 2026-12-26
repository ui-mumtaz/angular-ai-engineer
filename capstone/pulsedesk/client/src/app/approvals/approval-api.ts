import { Injectable } from '@angular/core';

export interface ApprovalView {
  id: string; status: 'waiting' | 'approved' | 'done' | 'rejected' | 'expired'; customer: string; orderId: string; item: string; amountCents: number;
  orderedDaysAgo: number; limitDays: number; reason: string; requestedBy: string; requestedAt: string; decidedBy: string | null; note: string | null; refundRef: string | null;
}
export interface HistoryLine { at: string; actor: string; event: string }
const LOST = "We can't reach the server. Please refresh, and look at the state before you decide again.";

@Injectable({ providedIn: 'root' })
export class ApprovalApi {
  /** The list, or a sentence for the user. */
  async list(): Promise<ApprovalView[] | string> {
    const res = await fetch('/api/approvals').catch(() => undefined);
    const body = await res?.json().catch(() => undefined);
    return res?.ok ? body : (body?.message ?? LOST);
  }
  async history(id: string): Promise<HistoryLine[]> {
    const res = await fetch(`/api/approvals/${id}/history`).catch(() => undefined);
    return res?.ok ? res.json() : [];
  }
  /** Sends the amount from the screen, so nobody approves a number that they haven't seen. */
  async decide(a: ApprovalView, decision: 'approve' | 'reject', note: string): Promise<string> {
    const res = await fetch(`/api/approvals/${a.id}/decision`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, note: note.trim(), amountCents: a.amountCents }) }).catch(() => undefined);
    const body = await res?.json().catch(() => undefined);
    if (!res?.ok) return body?.message ?? LOST;
    return body.status === 'done' ? `${a.orderId} is refunded.` : body.status === 'approved' ? `${a.orderId} is approved. The refund is still running.` : `${a.orderId} is rejected.`;
  }
}
