import { describe, expect, it } from 'vitest';
import { runAudit } from '../../src/domain/audit/runAudit.ts';
import { naira } from '../../src/domain/money.ts';
import type { AccountType } from '../../src/domain/transaction.ts';
import { statement } from './fixtures.ts';

function audit(rows: Parameters<typeof statement>[0], accountType: AccountType = 'unknown') {
  return runAudit(statement(rows), accountType);
}

function rules(report: ReturnType<typeof audit>) {
  return report.findings.map((item) => `${item.ruleId}:${item.severity}:${item.amountKobo}`);
}

describe('transfer fees', () => {
  it('flags any fee on a transfer of ₦5,000 or less after 1 May 2026, with its VAT', () => {
    const report = audit([
      ['2026-06-01', 'MOBILE TRF TO ADA', 3000],
      ['2026-06-01', 'NIP CHARGE', 10],
      ['2026-06-01', 'VAT ON NIP CHARGE', 0.75],
    ]);
    expect(rules(report)).toEqual(['transfer-fee-2026:overcharge:1075']);
    expect(report.owedKobo).toBe(1075);
  });

  it('flags only the part above the 2026 band', () => {
    const report = audit([
      ['2026-06-01', 'MOBILE TRF TO EMEKA', 20000],
      ['2026-06-01', 'NIP CHARGE', 25],
      ['2026-06-01', 'VAT ON NIP CHARGE', 1.88],
    ]);
    expect(rules(report)).toEqual(['transfer-fee-2026:overcharge:1613']);
  });

  it('accepts the 2020 band, including fees shown with VAT in one line', () => {
    const report = audit([
      ['2025-06-01', 'MOBILE TRF TO EMEKA', 20000],
      ['2025-06-01', 'NIP CHARGE', 26.88],
      ['2025-06-02', 'MOBILE TRF TO ADA', 3000],
      ['2025-06-02', 'NIP CHARGE', 10],
      ['2025-06-02', 'VAT ON NIP CHARGE', 0.75],
    ]);
    expect(report.findings).toEqual([]);
  });
});

describe('card maintenance', () => {
  it('flags every card maintenance fee after 1 May 2026', () => {
    expect(rules(audit([['2026-07-01', 'DEBIT CARD MAINTENANCE FEE', 50]]))).toEqual([
      'card-maintenance-2026:overcharge:5000',
    ]);
  });

  it('caps savings cards at ₦50 per quarter before May 2026', () => {
    const report = audit(
      [
        ['2025-01-31', 'CARD MAINTENANCE FEE', 50],
        ['2025-02-28', 'CARD MAINTENANCE FEE', 50],
      ],
      'savings',
    );
    expect(rules(report)).toEqual(['card-maintenance-2020:overcharge:5000']);
  });

  it('flags all card maintenance on current accounts before May 2026', () => {
    expect(rules(audit([['2025-01-31', 'CARD MAINTENANCE FEE', 50]], 'current'))).toEqual([
      'card-maintenance-2020:overcharge:5000',
    ]);
  });
});

describe('alerts', () => {
  it('flags email alert charges', () => {
    expect(rules(audit([['2025-03-01', 'EMAIL ALERT CHARGE', 20]]))).toEqual(['email-alert-2020:overcharge:2000']);
  });

  it('lists SMS charges for review without counting them as owed', () => {
    const report = audit([
      ['2026-05-31', 'SMS ALERT CHARGES', 120],
      ['2026-06-30', 'SMS ALERT CHARGES', 96],
    ]);
    expect(rules(report)).toEqual(['sms-alert-review:review:21600']);
    expect(report.owedKobo).toBe(0);
    expect(report.reviewKobo).toBe(naira(216));
  });
});

describe('stamp duty and transfer levy', () => {
  it('flags stamp duty on a transfer below ₦10,000 in 2026', () => {
    expect(
      rules(
        audit([
          ['2026-02-01', 'MOBILE TRF TO ADA', 5000],
          ['2026-02-01', 'STAMP DUTY', 50],
        ]),
      ),
    ).toEqual(['transfer-levy-2026:overcharge:5000']);
  });

  it('flags stamp duty taken from the receiver in 2026', () => {
    expect(
      rules(
        audit([
          ['2026-02-01', 'NIP TRANSFER FROM CHIDI', 0, 50000],
          ['2026-02-01', 'STAMP DUTY', 50],
        ]),
      ),
    ).toEqual(['transfer-levy-2026:overcharge:5000']);
  });

  it('accepts stamp duty paid by the sender on ₦10,000 or more', () => {
    expect(
      audit([
        ['2026-02-01', 'MOBILE TRF TO EMEKA', 20000],
        ['2026-02-01', 'STAMP DUTY', 50],
      ]).findings,
    ).toEqual([]);
  });

  it('flags the old levy on money received below ₦10,000', () => {
    expect(
      rules(
        audit([
          ['2025-06-01', 'NIP TRANSFER FROM CHIDI', 0, 5000],
          ['2025-06-01', 'EMTL', 50],
        ]),
      ),
    ).toEqual(['transfer-levy-2020:overcharge:5000']);
  });
});

describe('account maintenance', () => {
  it('caps current account maintenance at ₦0.5 per mille in 2026', () => {
    const report = audit(
      [
        ['2026-06-10', 'MOBILE TRF TO SUPPLIER', 100000],
        ['2026-06-30', 'ACCOUNT MAINTENANCE FEE', 200],
      ],
      'current',
    );
    expect(rules(report)).toEqual(['account-maintenance:overcharge:15000']);
  });

  it('flags account maintenance on savings accounts', () => {
    expect(rules(audit([['2025-06-30', 'ACCOUNT MAINTENANCE FEE', 100]], 'savings'))).toEqual([
      'account-maintenance:overcharge:10000',
    ]);
  });
});

describe('duplicates and totals', () => {
  it('flags a fee charged twice for one transfer and reports each kobo once', () => {
    const report = audit([
      ['2026-06-01', 'MOBILE TRF TO ADA', 3000],
      ['2026-06-01', 'NIP CHARGE', 10],
      ['2026-06-01', 'NIP CHARGE', 10],
    ]);
    expect(rules(report)).toEqual(['transfer-fee-2026:overcharge:1000', 'duplicate-fee:duplicate:1000']);
    expect(report.owedKobo).toBe(2000);
  });

  it('keeps the larger finding when two rules flag the same charge', () => {
    const report = audit([
      ['2026-06-01', 'MOBILE TRF TO EMEKA', 20000],
      ['2026-06-01', 'NIP CHARGE', 25],
      ['2026-06-01', 'NIP CHARGE', 25],
    ]);
    expect(rules(report)).toEqual(['transfer-fee-2026:overcharge:1425', 'duplicate-fee:duplicate:2500']);
    expect(report.owedKobo).toBe(3925);
  });

  it('summarises fees by kind', () => {
    const report = audit([
      ['2026-06-01', 'MOBILE TRF TO EMEKA', 20000],
      ['2026-06-01', 'NIP CHARGE', 10],
      ['2026-06-01', 'STAMP DUTY', 50],
    ]);
    expect(report.totalFeesKobo).toBe(6000);
    expect(report.byFeeKind.transfer_fee).toBe(1000);
    expect(report.byFeeKind.stamp_duty).toBe(5000);
    expect(report.period).toEqual({ from: '2026-06-01', to: '2026-06-01' });
  });
});
