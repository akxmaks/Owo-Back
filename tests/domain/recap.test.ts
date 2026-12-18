import { describe, expect, it } from 'vitest';
import { auditClassified, prepareTransactions } from '../../src/domain/audit/runAudit.ts';
import { naira } from '../../src/domain/money.ts';
import { buildRecap } from '../../src/domain/recap/buildRecap.ts';
import { statement } from './fixtures.ts';

describe('buildRecap', () => {
  const transactions = prepareTransactions(
    statement([
      ['2026-06-01', 'MOBILE TRF TO ADA', 3000],
      ['2026-06-01', 'NIP CHARGE', 10],
      ['2026-06-01', 'VAT ON NIP CHARGE', 0.75],
      ['2026-06-30', 'SMS ALERT CHARGES', 120],
      ['2026-07-10', 'MOBILE TRF TO EMEKA', 20000],
      ['2026-07-10', 'NIP CHARGE', 10],
      ['2026-07-10', 'STAMP DUTY', 50],
      ['2026-07-20', 'REVERSAL OF NIP CHARGE', 0, 10],
    ]),
  );
  const recap = buildRecap(transactions, auditClassified(transactions, 'unknown'));

  it('counts charges without VAT rows and without reversed fees', () => {
    expect(recap.chargeCount).toBe(3);
    expect(recap.totalFeesKobo).toBe(naira(10 + 0.75 + 120 + 50));
    expect(recap.days).toBe(50);
  });

  it('finds the most expensive month and the biggest group, with VAT counted under its fee', () => {
    expect(recap.topMonth).toEqual({ month: '2026-06', kobo: naira(130.75) });
    expect(recap.topGroup).toEqual({ group: 'sms', kobo: naira(120), count: 1 });
    expect(recap.smsKobo).toBe(naira(120));
  });

  it('carries the amount owed and how many charges it covers', () => {
    expect(recap.owedKobo).toBe(naira(10.75));
    expect(recap.flaggedCount).toBe(1);
  });
});
