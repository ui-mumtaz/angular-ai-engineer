import api from '../../../knowledge/api.md';
import cancel from '../../../knowledge/cancel.md';
import exports from '../../../knowledge/export.md';
import members from '../../../knowledge/members.md';
import notifications from '../../../knowledge/notifications.md';
import plans from '../../../knowledge/plans.md';
import receipts from '../../../knowledge/receipts.md';
import refunds from '../../../knowledge/refunds.md';
import signIn from '../../../knowledge/sign-in.md';
import supportHours from '../../../knowledge/support-hours.md';

/** The same help pages that the real server reads. */
export const HELP_PAGES: Record<string, string> = {
  'api.md': api, 'cancel.md': cancel, 'export.md': exports, 'members.md': members, 'notifications.md': notifications,
  'plans.md': plans, 'receipts.md': receipts, 'refunds.md': refunds, 'sign-in.md': signIn, 'support-hours.md': supportHours,
};
