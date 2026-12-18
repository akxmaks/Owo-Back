import { naira } from '../../src/domain/money.ts';
import type { Transaction } from '../../src/domain/transaction.ts';

export function statement(rows: readonly [date: string, narration: string, debit: number, credit?: number][]): Transaction[] {
  return rows.map(([date, narration, debit, credit = 0], index) => ({
    id: `t${index + 1}`,
    date,
    narration,
    debit: naira(debit),
    credit: naira(credit),
    balance: null,
    rowIndex: index,
  }));
}
