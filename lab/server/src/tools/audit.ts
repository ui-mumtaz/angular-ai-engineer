import type { ToolOutcome } from './tool.js';

/** One attempt to use a tool, also when it was refused. Who, what, how it ended. No arguments and no results: they can contain customer data. */
export interface AuditEvent {
  at: string;
  requestId: string;
  userId: string;
  customerId: string;
  tool: string;
  outcome: ToolOutcome;
  changes: boolean;
  repeated?: boolean;
  /** What was created or changed, for example an order number. */
  ref?: string;
}
export type Audit = (event: AuditEvent) => void;
export const auditLog: Audit = (event) => console.log(`[audit] ${JSON.stringify(event)}`);
