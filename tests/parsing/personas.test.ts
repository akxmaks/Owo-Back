import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runAudit } from '../../src/domain/audit/runAudit.ts';
import { guessAccountType } from '../../src/parsing/accountType.ts';
import { guessColumns } from '../../src/parsing/columns/guessColumns.ts';
import { normalize } from '../../src/parsing/normalize.ts';
import type { RawTable } from '../../src/parsing/rawTable.ts';
import { parseCsv } from '../../src/parsing/sheet/parseCsv.ts';
import { parseMarkupTable } from '../../src/parsing/sheet/parseMarkupTable.ts';

const samples = resolve(__dirname, '../../public/samples');

function audit(table: RawTable, accountType: 'savings' | 'current') {
  const guess = guessColumns(table);
  expect(guess.mapping).not.toBeNull();
  const { transactions, skippedRows } = normalize(table, guess.headerRow, guess.mapping!);
  return { guess, transactions, skippedRows, report: runAudit(transactions, accountType) };
}

describe('persona samples', () => {
  it('reads Ada’s fintech CSV with one signed Debit/Credit column', () => {
    const { guess, transactions, skippedRows, report } = audit(parseCsv(readFileSync(resolve(samples, 'ada-wallet-statement.csv'), 'utf8')), 'savings');
    expect(guess.mapping).toMatchObject({ amount: 3, debit: null, credit: null });
    expect(transactions).toHaveLength(482);
    expect(skippedRows).toBe(0);
    expect(report.owedKobo).toBe(200_750);
    expect(new Set(report.findings.map((item) => item.title))).toEqual(
      new Set(['Stamp duty charged to the receiver', 'Transfer fee above the CBN limit', 'Card maintenance fee is no longer allowed']),
    );
  });

  it('reads Musa’s bank Excel export with a DR/CR column and finds his current account', () => {
    const table = parseMarkupTable(readFileSync(resolve(samples, 'musa-trading-statement.xls'), 'utf8'));
    const { guess, transactions, report } = audit(table, 'current');
    expect(guessAccountType(table, guess.headerRow)).toBe('current');
    expect(guess.mapping).toMatchObject({ amount: 2, direction: 3 });
    expect(transactions).toHaveLength(832);
    expect(report.owedKobo).toBe(1_039_786);
    expect(report.reviewKobo).toBe(136_400);
    expect(report.findings.some((item) => item.title === 'Duplicate transfer fee')).toBe(true);
  });
});
