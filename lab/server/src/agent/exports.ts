import { z } from 'zod';
import { defineTool } from '../tools/tool.js';

/** Demo data for one investigation: why did an export fail? Each cause needs a different next step. All tools only read. */
const EXPORTS = [
  { id: 'EXP-303', customerId: 'cus_a', project: 'Cedar', status: 'running', date: '2026-12-25' },
  { id: 'EXP-302', customerId: 'cus_a', project: 'Borealis', status: 'failed', date: '2026-12-24', error: 'service_unavailable', service: 'files' },
  { id: 'EXP-301', customerId: 'cus_a', project: 'Atlas', status: 'failed', date: '2026-12-24', error: 'storage_full', needs_gb: 4 },
  { id: 'EXP-300', customerId: 'cus_b', project: 'Atlas', status: 'finished', date: '2026-12-20' },
];
const STORAGE: Record<string, { used_gb: number; total_gb: number; biggest_projects: object[] }> = {
  cus_a: { used_gb: 97.5, total_gb: 100, biggest_projects: [{ project: 'Old campaign videos', gb: 41 }, { project: 'Atlas', gb: 22 }] },
};
const SERVICES: Record<'files' | 'exports' | 'sign-in', object> = {
  files: { status: 'working', last_incident: { from: '2026-12-24 09:10', to: '2026-12-24 11:40', reason: 'slow disks' } },
  exports: { status: 'working', last_incident: null },
  'sign-in': { status: 'working', last_incident: null },
};

export const listExports = defineTool({
  name: 'list_exports',
  description: 'Returns the exports of the signed-in customer, newest first: id, project, status, date. It does not say why an export failed; use get_export for that.',
  needs: 'exports:read',
  input: z.object({}),
  async run(_, { who }) { return { exports: EXPORTS.filter((e) => e.customerId === who.customerId).map(({ id, project, status, date }) => ({ id, project, status, date })) }; },
});
export const getExport = defineTool({
  name: 'get_export',
  description: 'Returns the details of one export, with the error code if it failed. You need an export id from list_exports.',
  needs: 'exports:read',
  input: z.object({ export_id: z.string().regex(/^EXP-\d{3}$/).describe('Export id, for example EXP-123') }),
  async run({ export_id }, { who }) {
    const found = EXPORTS.find((e) => e.id === export_id && e.customerId === who.customerId);
    if (!found) return { error: 'export_not_found' };
    const { customerId: _, ...visible } = found;
    return visible;
  },
});
export const getStorage = defineTool({
  name: 'get_storage',
  description: 'Returns how much storage the signed-in customer uses, how much is free, and the biggest projects. Use it when an error is about storage.',
  needs: 'exports:read',
  input: z.object({}),
  async run(_, { who }) {
    const s = STORAGE[who.customerId];
    return s ? { ...s, free_gb: s.total_gb - s.used_gb } : { error: 'no_data' }; // our code subtracts: the model sometimes forgot to
  },
});
export const getServiceStatus = defineTool({
  name: 'get_service_status',
  description: 'Returns if one of our services works now, and its last incident. Use it when an error names a service.',
  needs: 'exports:read',
  input: z.object({ service: z.enum(['files', 'exports', 'sign-in']) }),
  async run({ service }) { return SERVICES[service]; },
});

export const exportAgent = {
  instructions: `You find out why something went wrong for a customer of a SaaS product, and you say what they can do now.
Work step by step: look at the facts, then decide what you need next. Facts come only from the tools. Never guess a cause.
When you know the cause, stop and answer in at most 4 short sentences. If you can't find it, say what you checked.`,
  tools: [listExports, getExport, getStorage, getServiceStatus],
};
