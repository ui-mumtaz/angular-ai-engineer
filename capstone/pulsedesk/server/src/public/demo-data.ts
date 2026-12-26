/** The people of the public demo. The same as in db/seed, but without passwords and without the two permissions that strangers don't get: uploads and tokens for other programs. */
const OWNER = ['orders:read', 'help:read', 'handover:create', 'refunds:request'], MEMBER = ['orders:read', 'help:read', 'handover:create'];
const TEAM = ['help:read', 'docs:staff', 'tickets:answer', 'refunds:approve'];
export const CUSTOMERS = [{ id: 'cus_a', name: 'Alder Studio' }, { id: 'cus_b', name: 'Birch Logistics' }, { id: 'cus_team', name: 'PulseDesk team' }];
export const PEOPLE = [
  { id: 'anna', customerId: 'cus_a', name: 'Anna', can: OWNER },
  { id: 'ben', customerId: 'cus_a', name: 'Ben', can: MEMBER },
  { id: 'cara', customerId: 'cus_b', name: 'Cara', can: OWNER },
  { id: 'dana', customerId: 'cus_team', name: 'Dana', can: TEAM },
  { id: 'eli', customerId: 'cus_team', name: 'Eli', can: [...TEAM, 'usage:read'] },
] as const;
/** `daysAgo` and not a date: the time limit for a refund is 14 days, and this demo has to work next month, too. */
export const ORDERS = [
  { id: 'ORD-1042', customerId: 'cus_a', item: '5 extra seats', status: 'processing', cents: 60_00, daysAgo: 4 },
  { id: 'ORD-1038', customerId: 'cus_a', item: 'Team plan, 1 year', status: 'active', cents: 480_00, daysAgo: 53 },
  { id: 'ORD-1040', customerId: 'cus_b', item: 'Starter plan, 1 year', status: 'refunded', cents: 120_00, daysAgo: 37 },
  { id: 'ORD-1041', customerId: 'cus_b', item: 'Starter plan, 1 year', status: 'active', cents: 120_00, daysAgo: 25 },
];
