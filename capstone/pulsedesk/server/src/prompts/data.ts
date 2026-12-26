/** Values are data. Escaping "<" means a value can never close its own section or open a new one. */
export const data = (v: string | number) => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
