/** Demo data for this lab only. The passwords are public, so never put these users into a database that other people can reach. */
export const DEMO_CUSTOMERS = [{ id: 'cus_a', name: 'Alpine Tools' }, { id: 'cus_b', name: 'Bluebird Studio' }, { id: 'cus_team', name: 'Acme Desk (our own team)' }];
export const DEMO_USERS = [
  { id: 'anna', customerId: 'cus_a', name: 'Anna', email: 'anna@alpine.example', password: 'demo-only anna 2026', can: ['orders:read', 'seats:add', 'messages:read', 'refunds:request'] },
  { id: 'ben', customerId: 'cus_a', name: 'Ben', email: 'ben@alpine.example', password: 'demo-only ben 2026', can: ['orders:read'] },
  { id: 'cara', customerId: 'cus_b', name: 'Cara', email: 'cara@bluebird.example', password: 'demo-only cara 2026', can: ['orders:read', 'seats:add', 'refunds:request'] },
  { id: 'dana', customerId: 'cus_team', name: 'Dana', email: 'dana@acme-desk.example', password: 'demo-only dana 2026', can: ['orders:read', 'refunds:request', 'refunds:approve'] },
  { id: 'eli', customerId: 'cus_team', name: 'Eli', email: 'eli@acme-desk.example', password: 'demo-only eli 2026', can: ['orders:read', 'refunds:approve'] },
];
export const DEMO_ORDERS = [
  { id: 'ORD-1042', customerId: 'cus_a', item: '5 extra seats', status: 'processing', cents: 60_00, date: '2026-12-22' },
  { id: 'ORD-1038', customerId: 'cus_a', item: 'Team plan, 1 year', status: 'active', cents: 480_00, date: '2026-11-03' },
  { id: 'ORD-1040', customerId: 'cus_b', item: 'Starter plan, 1 year', status: 'refunded', cents: 120_00, date: '2026-11-19' },
  { id: 'ORD-1041', customerId: 'cus_b', item: 'Starter plan, 1 year', status: 'active', cents: 120_00, date: '2026-12-01' },
  { id: 'ORD-1050', customerId: 'cus_team', item: '3 extra seats', status: 'active', cents: 36_00, date: '2026-12-20' },
];
