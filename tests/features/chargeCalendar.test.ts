import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { auditClassified, prepareTransactions } from '../../src/domain/audit/runAudit.ts';
import { buildChargeCalendar, MAX_WEEKS } from '../../src/features/audit/chargeCalendar.ts';
import { chargeCount, markedRows } from '../../src/features/audit/summarize.ts';
import { guessColumns } from '../../src/parsing/columns/guessColumns.ts';
import { normalize } from '../../src/parsing/normalize.ts';
import { parseCsv } from '../../src/parsing/sheet/parseCsv.ts';

const samples = resolve(__dirname, '../../public/samples');

function shop() {
  const table = parseCsv(readFileSync(resolve(samples, 'demo-statement.csv'), 'utf8'));
  const guess = guessColumns(table);
  const { transactions: rows } = normalize(table, guess.headerRow, guess.mapping!);
  const transactions = prepareTransactions(rows);
  const byId = new Map(transactions.map((row) => [row.id, row]));
  const report = auditClassified(transactions, 'current');
  return { report, transactions, marks: markedRows(report, byId) };
}

describe('buildChargeCalendar', () => {
  it('lays every day of the period into Monday-first weeks', () => {
    const { report, transactions, marks } = shop();
    const calendar = buildChargeCalendar(report, transactions, marks);
    expect(calendar.weeks.length).toBeLessThanOrEqual(MAX_WEEKS);
    for (const week of calendar.weeks) expect(week.days).toHaveLength(7);
    const days = calendar.weeks.flatMap((week) => week.days).filter((day) => day !== null);
    expect(days).toHaveLength(calendar.totalDays);
    expect(days[0]?.date).toBe(calendar.from);
    expect(days.at(-1)?.date).toBe(calendar.to);
  });

  it('counts the same charges and owed amount as the results screen', () => {
    const { report, transactions, marks } = shop();
    const calendar = buildChargeCalendar(report, transactions, marks);
    const days = calendar.weeks.flatMap((week) => week.days).filter((day) => day !== null);
    if (!calendar.trimmed) {
      expect(days.reduce((sum, day) => sum + day.charges, 0)).toBe(chargeCount(transactions));
      expect(days.reduce((sum, day) => sum + day.owedKobo, 0)).toBe(report.owedKobo);
    }
    expect(calendar.owedDays).toBeGreaterThan(0);
    expect(calendar.worst?.level).toBe(4);
    expect(days.every((day) => (day.tone === 'owed') === day.owedKobo > 0)).toBe(true);
  });

  it('finds the longest run of days over the rules', () => {
    const { report, transactions, marks } = shop();
    const calendar = buildChargeCalendar(report, transactions, marks);
    const days = calendar.weeks.flatMap((week) => week.days).filter((day) => day !== null);
    const streak = calendar.streak!;
    const run = days.filter((day) => day.date >= streak.from && day.date <= streak.to);
    expect(run).toHaveLength(streak.days);
    expect(run.every((day) => day.owedKobo > 0)).toBe(true);
    expect(run.reduce((sum, day) => sum + day.owedKobo, 0)).toBe(streak.owedKobo);
    let longest = 0;
    let current = 0;
    for (const day of days) {
      current = day.owedKobo > 0 ? current + 1 : 0;
      longest = Math.max(longest, current);
    }
    expect(streak.days).toBe(longest);
  });
});
