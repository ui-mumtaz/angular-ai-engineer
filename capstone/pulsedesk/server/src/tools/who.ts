/** Everything that somebody may do here. A new permission is a decision, so it is written down in this list. */
export const PERMISSIONS = ['orders:read', 'help:read', 'handover:create', 'refunds:request', 'docs:write', 'mcp:use', 'docs:staff', 'tickets:answer', 'refunds:approve', 'usage:read'] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Who is asking. Built by our server from the session. Nothing in here ever comes from the model or from the request body. */
export interface Who {
  userId: string;
  customerId: string;
  can: ReadonlySet<Permission>;
}
/** Somebody without a name, who sees what every visitor sees. */
export const NOBODY_SPECIAL: Who = { userId: '', customerId: '', can: new Set() };
