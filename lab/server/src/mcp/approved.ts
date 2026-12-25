import type { Approved } from './client.js';

/**
 * Which tools of which server our assistant may use. A person has read each definition: `npm run l24 -- approve` prints them.
 * A new version of a server that changes a text also changes the fingerprint. Then this file has to change too, in a review.
 */
export const SUPPORT_TOOLS: Approved[] = [
  { tool: 'get_order', needs: 'orders:read', fingerprint: '7d35f4ddab4098989f6e5d81aecc1c96' },
  { tool: 'list_orders', needs: 'orders:read', fingerprint: '7cb4ea5b6a09b13491a0e214381063ed' },
  { tool: 'search_help', needs: 'orders:read', fingerprint: 'b8aacf037aba7738dbb9c9a07105916c' },
];

/** The service of another company. Our note says "changes nothing", because we asked them. Their own hint isn't a proof. */
export const STATUS_TOOLS: Approved[] = [{ tool: 'service_status', needs: 'orders:read', fingerprint: 'cff94b40804656747184c3feb70dd362' }];
