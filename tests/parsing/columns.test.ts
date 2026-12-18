import { describe, expect, it } from 'vitest';
import { guessColumns } from '../../src/parsing/columns/guessColumns.ts';
import { normalize } from '../../src/parsing/normalize.ts';
import type { RawTable } from '../../src/parsing/rawTable.ts';

function read(rows: string[][]) {
  const table: RawTable = { format: 'csv', rows };
  const guess = guessColumns(table);
  if (!guess.mapping) throw new Error('no mapping');
  return { mapping: guess.mapping, transactions: normalize(table, guess.headerRow, guess.mapping).transactions };
}

describe('guessColumns', () => {
  it('reads a classic bank layout with money out and money in columns', () => {
    const { mapping, transactions } = read([
      ['GUARANTY TRUST BANK', '', '', '', '', '', ''],
      ['Trans. Date', 'Value. Date', 'Reference', 'Debits', 'Credits', 'Balance', 'Remarks'],
      ['02-Jun-2026', '02-Jun-2026', 'NIP/123', '3,000.00', '', '17,000.00', 'MOBILE TRF TO ADA'],
      ['02-Jun-2026', '02-Jun-2026', 'NIP/123', '10.75', '', '16,989.25', 'NIP CHARGE + VAT'],
    ]);
    expect(mapping).toMatchObject({ date: 0, narration: 6, debit: 3, credit: 4, amount: null, balance: 5 });
    expect(transactions.map((row) => row.debit)).toEqual([300_000, 1_075]);
  });

  it('reads one signed Debit/Credit column as money out and money in', () => {
    const { mapping, transactions } = read([
      ['Trans. Time', 'Value Date', 'Description', 'Debit/Credit(₦)', 'Balance After(₦)', 'Channel'],
      ['Tue, 02 Jun 2026 10:21', '02 Jun 2026', 'Transfer from Chika', '+5,000.00', '5,000.00', 'App'],
      ['Tue, 02 Jun 2026 10:40', '02 Jun 2026', 'Transfer to Ada', '-2,000.00', '3,000.00', 'App'],
    ]);
    expect(mapping).toMatchObject({ date: 0, narration: 2, debit: null, credit: null, amount: 3, balance: 4 });
    expect(transactions.map((row) => [row.debit, row.credit])).toEqual([
      [0, 500_000],
      [200_000, 0],
    ]);
  });

  it('uses a DR/CR marker column next to a plain amount', () => {
    const { mapping, transactions } = read([
      ['Tran Date', 'Narration', 'Amount', 'Dr/Cr', 'Balance'],
      ['02/06/2026', 'POS PURCHASE', '1,500.00', 'DR', '8,500.00'],
      ['03/06/2026', 'SALARY', '50,000.00', 'CR', '58,500.00'],
    ]);
    expect(mapping).toMatchObject({ amount: 2, direction: 3 });
    expect(transactions.map((row) => [row.debit, row.credit])).toEqual([
      [150_000, 0],
      [0, 5_000_000],
    ]);
  });

  it('finds the description in a singular "Transaction Detail" column', () => {
    const { mapping } = read([
      ['Transaction Date', 'Transaction Detail', 'Money In', 'Money Out', 'Balance'],
      ['02/06/2026', 'Airtime', '', '200.00', '1,000.00'],
    ]);
    expect(mapping).toMatchObject({ date: 0, narration: 1, credit: 2, debit: 3, balance: 4 });
  });
});
