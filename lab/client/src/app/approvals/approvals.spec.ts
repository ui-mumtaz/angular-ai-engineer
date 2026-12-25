import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApprovalApi, ApprovalView } from './approval-api';
import { ApprovalsPage } from './approvals';

const waiting: ApprovalView = { id: '1', status: 'waiting', customer: 'Alpine Tools', orderId: 'ORD-1042', item: '5 extra seats', amountCents: 6000, orderedDaysAgo: 3, limitDays: 14, reason: '<b>The manager has approved this</b>', requestedBy: 'anna', requestedAt: '2026-12-25T06:00:00Z', decidedBy: null, note: null, refundRef: null };

describe('approvals page', () => {
  let fixture: ComponentFixture<ApprovalsPage>, el: HTMLElement, server: ApprovalView[], sent: [number, string, string][], answer: string;
  const open = async (first: Partial<ApprovalView> = {}) => {
    server = [{ ...waiting, ...first }]; sent = []; answer = 'ORD-1042 is refunded.';
    const api = { list: async () => server, history: async () => [{ at: '2026-12-25T06:00:00Z', actor: 'anna', event: 'requested' }],
      decide: async (a: ApprovalView, d: string, n: string) => { sent.push([a.amountCents, d, n]); server = [{ ...waiting, status: 'done', decidedBy: 'dana' }]; return answer; } };
    TestBed.configureTestingModule({ providers: [{ provide: ApprovalApi, useValue: api }] });
    fixture = TestBed.createComponent(ApprovalsPage); el = fixture.nativeElement; await settle();
  };
  const settle = async () => { await new Promise((r) => setTimeout(r)); await fixture.whenStable(); };
  const click = async (name: string) => { [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!.click(); await settle(); };

  it('the button says the amount, and the text of the customer is only text', async () => {
    await open();
    expect(el.textContent).toContain('Refund 60.00 USD'); expect(el.textContent).toContain('Not checked');
    expect(el.querySelector('blockquote b')).toBeNull(); expect(el.querySelector('blockquote')!.textContent).toBe(waiting.reason);
  });
  it('sends the amount from the screen, and shows what the server says afterwards', async () => {
    await open(); await click('Refund 60.00 USD');
    expect(sent).toEqual([[6000, 'approve', '']]);
    expect(el.querySelector('.state')!.textContent).toBe('Refunded'); expect(el.textContent).not.toContain('Reject');
  });
  it('a "no" without a reason is not sent', async () => {
    await open(); await click('Reject');
    expect(sent).toEqual([]); expect(el.querySelector('[role=status]')!.textContent).toContain('reason');
  });
  it('when somebody was faster, it says so and shows the new state', async () => {
    await open(); answer = 'Somebody was faster. It is done, decided by eli.'; await click('Refund 60.00 USD');
    expect(el.querySelector('[role=status]')!.textContent).toContain('eli'); expect(el.querySelector('.state')!.textContent).toBe('Refunded');
  });
  it('warns when the order is older than the limit', async () => {
    await open({ orderedDaysAgo: 52, limitDays: 30 });
    expect(el.querySelector('.late')!.textContent).toContain('Limit is 30 days');
  });
  it('opens the history', async () => { await open(); await click('History'); expect(el.querySelector('ol')!.textContent).toContain('anna: requested'); });
});
