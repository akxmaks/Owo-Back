import type { Transaction } from '../domain/transaction.ts';
import type { ColumnMapping } from './columns/guessColumns.ts';
import type { RawTable } from './rawTable.ts';
import { parseAmount, parseDate, parseDirection } from './values.ts';

export interface NormalizeResult {
  transactions: Transaction[];
  skippedRows: number;
}

function cellAt(row: readonly string[], column: number | null): string {
  return column === null ? '' : (row[column] ?? '');
}

function moneyFor(row: readonly string[], mapping: ColumnMapping): { debit: number; credit: number } | null {
  if (mapping.amount !== null) {
    const amount = parseAmount(cellAt(row, mapping.amount));
    if (!amount) return null;
    const marked = parseDirection(cellAt(row, mapping.direction));
    const sign = marked !== 0 ? marked : amount.sign;
    return sign < 0 ? { debit: amount.kobo, credit: 0 } : { debit: 0, credit: amount.kobo };
  }
  const debit = parseAmount(cellAt(row, mapping.debit));
  const credit = parseAmount(cellAt(row, mapping.credit));
  if (!debit && !credit) return null;
  return { debit: debit?.kobo ?? 0, credit: credit?.kobo ?? 0 };
}

export function normalize(table: RawTable, headerRow: number, mapping: ColumnMapping): NormalizeResult {
  const transactions: Transaction[] = [];
  let skippedRows = 0;

  table.rows.slice(headerRow + 1).forEach((row, offset) => {
    const rowIndex = headerRow + 1 + offset;
    const date = parseDate(cellAt(row, mapping.date), mapping.dateOrder);
    const money = moneyFor(row, mapping);
    if (!date || !money || (money.debit === 0 && money.credit === 0)) {
      skippedRows += 1;
      return;
    }
    const balance = parseAmount(cellAt(row, mapping.balance));
    transactions.push({
      id: `r${rowIndex}`,
      date,
      narration: cellAt(row, mapping.narration).replace(/\s+/g, ' ').trim(),
      debit: money.debit,
      credit: money.credit,
      balance: balance ? balance.kobo * (balance.sign < 0 ? -1 : 1) : null,
      rowIndex,
    });
  });

  return { transactions, skippedRows };
}
