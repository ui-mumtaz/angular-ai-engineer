export interface KnownError { code: string; text: string; category: 'bug' | 'account' | 'billing'; priority: 'low' | 'medium' | 'high'; help: string }

/** Our own list. The model reads a code from a picture, but what it means is decided here. */
export const KNOWN_ERRORS: readonly KnownError[] = [
  { code: 'E3085', text: 'Upload failed. Your storage is full.', category: 'account', priority: 'medium', help: 'Delete files that you no longer need, or change to a bigger plan.' },
  { code: 'E3086', text: 'Upload failed. The connection was lost.', category: 'bug', priority: 'medium', help: 'Check your connection, and upload the file again.' },
  { code: 'E7120', text: 'The payment was declined by your bank.', category: 'billing', priority: 'high', help: 'Try another card, or ask your bank.' },
];
export const findError = (code: string) => KNOWN_ERRORS.find((e) => e.code === code);
