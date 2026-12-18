export type ColumnRole = 'date' | 'valueDate' | 'narration' | 'debit' | 'credit' | 'amount' | 'balance' | 'reference';

const DEBIT_WORDS = /\b(debits?|withdrawals?|money\s*out|paid\s*out|dr)\b/i;
const CREDIT_WORDS = /\b(credits?|deposits?|lodgements?|money\s*in|paid\s*in|cr)\b/i;
const IN_AND_OUT = /\bmoney\s*(in\s*\/\s*out|out\s*\/\s*in)\b/i;

export const HEADER_PATTERNS: readonly { role: ColumnRole; pattern: RegExp }[] = [
  { role: 'valueDate', pattern: /\bvalue\s*date\b|\bval\.?\s*date\b/i },
  { role: 'date', pattern: /\b(trans(action)?\.?\s*(date|time)|txn\s*(date|time)|tran\s*date|post(ed|ing)?\s*date|date)\b/i },
  { role: 'balance', pattern: /\b(balance|bal)\b/i },
  {
    role: 'narration',
    pattern: /\b(narr?ation|description|details?|remarks?|particulars|memo)\b/i,
  },
  { role: 'debit', pattern: DEBIT_WORDS },
  { role: 'credit', pattern: CREDIT_WORDS },
  { role: 'amount', pattern: /\bamount\b/i },
  { role: 'reference', pattern: /\b(ref(erence)?|chq|cheque|doc\s*no)\b/i },
];

export const NUMERIC_ROLES: ReadonlySet<ColumnRole> = new Set(['debit', 'credit', 'amount', 'balance']);

function isInAndOut(text: string): boolean {
  return IN_AND_OUT.test(text) || (DEBIT_WORDS.test(text) && CREDIT_WORDS.test(text));
}

export function roleOf(text: string): ColumnRole | null {
  if (!/\bbal(ance)?\b/i.test(text) && isInAndOut(text)) return 'amount';
  return HEADER_PATTERNS.find(({ pattern }) => pattern.test(text))?.role ?? null;
}

export function headerScore(cells: readonly string[]): number {
  return new Set(cells.map(roleOf).filter((role): role is ColumnRole => role !== null)).size;
}
