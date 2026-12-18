import { describe, expect, it } from 'vitest';
import { classifyAll } from '../../src/domain/classify/classifyTransaction.ts';
import { statement } from './fixtures.ts';

function kindsOf(rows: Parameters<typeof statement>[0]) {
  return classifyAll(statement(rows)).map((row) => (row.kind === 'fee' ? row.feeKind : row.kind));
}

describe('classifyTransaction', () => {
  it('recognises common Nigerian fee narrations', () => {
    expect(
      kindsOf([
        ['2026-06-01', 'NIP CHARGE 000013260601120501', 10],
        ['2026-06-01', 'VAT ON NIP CHARGE', 0.75],
        ['2026-06-01', 'SMS ALERT CHARGES FOR MAY 2026', 120],
        ['2026-06-01', 'E-MAIL ALERT FEE', 50],
        ['2026-06-01', 'DEBIT CARD MAINTENANCE FEE', 50],
        ['2026-06-01', 'ACCOUNT MAINTENANCE FEE', 150],
        ['2026-06-01', 'STAMP DUTY', 50],
        ['2025-06-01', 'ELECTRONIC MONEY TRANSFER LEVY', 50],
        ['2026-06-01', 'COMMISSION ON TRANSFER', 25],
      ]),
    ).toEqual([
      'transfer_fee',
      'vat',
      'sms_alert',
      'email_alert',
      'card_maintenance',
      'account_maintenance',
      'stamp_duty',
      'emtl',
      'transfer_fee',
    ]);
  });

  it('does not mistake a large payment for a fee', () => {
    expect(kindsOf([['2026-06-01', 'NIP TRF TO ADA OKAFOR school fees', 5000]])).toEqual(['transfer_out']);
  });

  it('labels money movements', () => {
    expect(
      kindsOf([
        ['2026-06-01', 'NIP TRANSFER FROM CHIDI OKAFOR', 0, 20000],
        ['2026-06-01', 'POS PURCHASE SHOPRITE LEKKI', 8500],
        ['2026-06-01', 'ATM WDL GTB ALLEN AVENUE', 20000],
        ['2026-06-01', 'MOBILE TRF TO EMEKA', 3000],
      ]),
    ).toEqual(['transfer_in', 'pos', 'atm', 'transfer_out']);
  });
});

describe('fees shown together with their VAT', () => {
  it('treats "charge + VAT" lines as the fee itself, not as VAT', () => {
    expect(
      kindsOf([
        ['2026-06-01', 'NIP CHARGE + VAT', 10.75],
        ['2026-06-01', 'TRANSFER FEE INCL. VAT', 26.88],
        ['2026-06-01', 'COMM ON NIP TRANSFER INCLUSIVE OF VAT', 53.75],
        ['2026-06-01', 'VAT ON NIP CHARGE', 0.75],
      ]),
    ).toEqual(['transfer_fee', 'transfer_fee', 'transfer_fee', 'vat']);
  });
});

describe('abbreviated fee narrations', () => {
  it('reads CHG, CHRG and TFR the way banks shorten them', () => {
    expect(
      kindsOf([
        ['2026-06-01', 'NIP CHG 000013260601', 10],
        ['2026-06-01', 'TFR CHRGS', 25],
        ['2026-06-01', 'SMS ALERT CHG MAY', 80],
        ['2026-06-01', 'ATM WDL CHG', 35],
        ['2026-06-01', 'STAMP DTY', 50],
        ['2025-06-01', 'ELECT MONEY TRF LEVY', 50],
      ]),
    ).toEqual(['transfer_fee', 'transfer_fee', 'sms_alert', 'atm_fee', 'stamp_duty', 'emtl']);
  });
});
