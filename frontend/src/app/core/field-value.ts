/** Values PlayClay sends for an empty field. They count as missing, not filled. */
const EMPTY_VALUES = new Set([
  'null',
  'undefined',
  'none',
  'nil',
  'na',
  'n/a',
  'n.a.',
  '-',
  '--',
  '—',
  'select',
  '--select--',
  '-- select --',
  'not set',
  'not available',
  '[object object]',
]);

/** The field's text, or '' when it is empty, a placeholder, or not a plain value. */
export function presentValue(value: unknown): string {
  if (value === null || value === undefined || typeof value === 'object') {
    return '';
  }
  const text = String(value).trim();
  return EMPTY_VALUES.has(text.toLowerCase()) ? '' : text;
}
