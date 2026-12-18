export type ColumnRole = 'date' | 'valueDate' | 'narration' | 'debit' | 'credit' | 'amount' | 'balance' | 'reference';

export const HEADER_PATTERNS: readonly { role: ColumnRole; pattern: RegExp }[] = [
  { role: 'valueDate', pattern: /\bvalue\s*date\b|\bval\.?\s*date\b/i },
  { role: 'date', pattern: /\b(trans(action)?\.?\s*date|txn\s*date|post(ed|ing)?\s*date|date)\b/i },
  { role: 'narration', pattern: /\b(narration|description|details|remarks?|particulars|transaction\s*details|memo)\b/i },
  { role: 'debit', pattern: /\b(debits?|withdrawals?|money\s*out|paid\s*out|dr)\b/i },
  { role: 'credit', pattern: /\b(credits?|deposits?|lodgements?|money\s*in|paid\s*in|cr)\b/i },
  { role: 'balance', pattern: /\b(balance|bal)\b/i },
  { role: 'amount', pattern: /\bamount\b/i },
  { role: 'reference', pattern: /\b(ref(erence)?|chq|cheque|doc\s*no)\b/i },
];

export const NUMERIC_ROLES: ReadonlySet<ColumnRole> = new Set(['debit', 'credit', 'amount', 'balance']);

export function roleOf(text: string): ColumnRole | null {
  return HEADER_PATTERNS.find(({ pattern }) => pattern.test(text))?.role ?? null;
}

export function headerScore(cells: readonly string[]): number {
  return new Set(cells.map(roleOf).filter((role): role is ColumnRole => role !== null)).size;
}
