import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runAudit } from '../../src/domain/audit/runAudit.ts';
import type { Transaction } from '../../src/domain/transaction.ts';
import { guessColumns } from '../../src/parsing/columns/guessColumns.ts';
import { normalize } from '../../src/parsing/normalize.ts';
import { rowsFromTextItems } from '../../src/parsing/pdf/rowsFromTextItems.ts';
import type { RawTable } from '../../src/parsing/rawTable.ts';
import { parseCsv } from '../../src/parsing/sheet/parseCsv.ts';
import { buildDemoStatement } from '../../scripts/demoStatementData.ts';
import { DEMO_CSV, DEMO_PDF, readPdfItemsInNode } from './demoPdf.ts';

const expected: Transaction[] = buildDemoStatement().map((row, index) => ({
  id: `e${index}`,
  date: row.date,
  narration: row.narration,
  debit: row.debit,
  credit: row.credit,
  balance: row.balance,
  rowIndex: index,
}));

function transactionsFrom(table: RawTable) {
  const guess = guessColumns(table);
  expect(guess.mapping).not.toBeNull();
  return normalize(table, guess.headerRow, guess.mapping!).transactions;
}

function comparable(transactions: readonly Transaction[]) {
  return transactions.map(({ date, narration, debit, credit, balance }) => ({ date, narration, debit, credit, balance }));
}

describe('statement pipeline', () => {
  it('reads the demo CSV exactly', () => {
    const transactions = transactionsFrom(parseCsv(readFileSync(DEMO_CSV, 'utf8')));
    expect(comparable(transactions)).toEqual(comparable(expected));
  });

  it('reads the demo PDF exactly, including wrapped narrations and repeated headers', async () => {
    const transactions = transactionsFrom(rowsFromTextItems(await readPdfItemsInNode(DEMO_PDF)));
    expect(comparable(transactions)).toEqual(comparable(expected));
  }, 30_000);

  it('gives the same audit result from the PDF as from the source data', async () => {
    const transactions = transactionsFrom(rowsFromTextItems(await readPdfItemsInNode(DEMO_PDF)));
    const fromPdf = runAudit(transactions, 'current');
    const fromSource = runAudit(expected, 'current');
    expect(fromPdf.owedKobo).toBe(fromSource.owedKobo);
    expect(fromPdf.findings.length).toBe(fromSource.findings.length);
    expect(fromSource.owedKobo).toBeGreaterThan(0);
  }, 30_000);

  it('guesses columns for a signed single-amount CSV without known headers', () => {
    const table = parseCsv(
      ['Account statement', '', '2026-06-01,MOBILE TRF TO ADA,-3000.00,97000.00', '2026-06-01,NIP CHARGE,-10.00,96990.00', '2026-06-02,NIP TRANSFER FROM EMEKA,20000.00,116990.00'].join('\n'),
    );
    const transactions = transactionsFrom(table);
    expect(transactions.map((row) => [row.narration, row.debit, row.credit])).toEqual([
      ['MOBILE TRF TO ADA', 300000, 0],
      ['NIP CHARGE', 1000, 0],
      ['NIP TRANSFER FROM EMEKA', 0, 2000000],
    ]);
  });
});
