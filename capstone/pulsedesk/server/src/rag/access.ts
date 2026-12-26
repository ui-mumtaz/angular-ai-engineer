import type { Who } from '../tools/who.js';

/** Who may see a document. It's an extra argument on purpose: whoever saves a document has to decide. */
export interface Access { customerId: string | null; audience: 'customers' | 'staff' }
export const PUBLIC: Access = { customerId: null, audience: 'customers' };
export const STAFF: Access = { customerId: null, audience: 'staff' };

/**
 * The one rule, as a part of the SQL query. `d` is the table of documents. Every query that reads passages uses it, not only the search.
 * Customers see the public pages and their own documents. Our team sees the public pages and the internal ones, but no private document of a customer.
 */
export const allowed = (customer: number, staff: number) =>
  `((d.audience = 'customers' and (d.customer_id is null or d.customer_id = $${customer})) or (d.audience = 'staff' and $${staff}::boolean))`;
export const accessValues = (who: Who): [string, boolean] => [who.customerId, who.can.has('docs:staff')];
