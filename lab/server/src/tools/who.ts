/** Every tool names one of these. A new permission is a decision, so it is written down here. */
export type Permission = 'orders:read' | 'seats:add' | 'docs:write' | 'docs:staff' | 'exports:read' | 'help:read' | 'handover:create' | 'refunds:request' | 'history:read' | 'messages:read' | 'refunds:approve';

/** Who is asking. Built by our server from the session. Nothing in here ever comes from the model or from the request body. */
export interface Who {
  userId: string;
  customerId: string;
  can: ReadonlySet<Permission>;
}

/** Demo users. A real application asks its database here, on every request, so a removed permission is gone at once. */
const USERS: Record<string, Who> = {
  anna: { userId: 'anna', customerId: 'cus_a', can: new Set<Permission>(['orders:read', 'seats:add', 'docs:write', 'exports:read', 'help:read', 'handover:create', 'refunds:request', 'history:read', 'messages:read']) },
  ben: { userId: 'ben', customerId: 'cus_a', can: new Set<Permission>(['orders:read', 'exports:read', 'help:read', 'handover:create', 'history:read']) },
  cara: { userId: 'cara', customerId: 'cus_b', can: new Set<Permission>(['orders:read', 'seats:add', 'docs:write', 'exports:read', 'help:read', 'handover:create', 'refunds:request', 'history:read', 'messages:read']) },
  dana: { userId: 'dana', customerId: 'our-team', can: new Set<Permission>(['docs:write', 'docs:staff']) }, // works in our support team
};
export const findUser = (id: string): Who | undefined => (Object.hasOwn(USERS, id) ? USERS[id] : undefined);
