import type { AccountType } from '../domain/transaction.ts';
import type { RawTable } from './rawTable.ts';

export function guessAccountType(table: RawTable, headerRow: number): AccountType {
  const text = table.rows
    .slice(0, Math.max(headerRow, 0) + 1)
    .flat()
    .join(' ')
    .toLowerCase();
  if (/\b(current|cheque|business)\s*(account)?\b/.test(text) && !/\bsavings\b/.test(text)) return 'current';
  if (/\bsavings?\b/.test(text)) return 'savings';
  return 'unknown';
}
