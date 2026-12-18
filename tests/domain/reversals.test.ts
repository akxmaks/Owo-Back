import { describe, expect, it } from 'vitest';
import { runAudit } from '../../src/domain/audit/runAudit.ts';
import { classifyAll } from '../../src/domain/classify/classifyTransaction.ts';
import { statement } from './fixtures.ts';

describe('charges the bank already reversed', () => {
  it('does not claim a fee that was refunded later', () => {
    const report = runAudit(
      statement([
        ['2026-06-01', 'MOBILE TRF TO ADA', 3000],
        ['2026-06-01', 'NIP CHARGE', 10],
        ['2026-06-20', 'REVERSAL OF NIP CHARGE', 0, 10],
      ]),
      'unknown',
    );
    expect(report.findings).toEqual([]);
    expect(report.owedKobo).toBe(0);
    expect(report.reversedFeeCount).toBe(1);
    expect(report.reversedKobo).toBe(1_000);
    expect(report.unmatchedRefundKobo).toBe(0);
  });

  it('matches one refund to a fee and its VAT together', () => {
    const report = runAudit(
      statement([
        ['2026-06-01', 'MOBILE TRF TO ADA', 3000],
        ['2026-06-01', 'NIP CHARGE', 10],
        ['2026-06-01', 'VAT ON NIP CHARGE', 0.75],
        ['2026-06-03', 'RVSL NIP CHARGE AND VAT', 0, 10.75],
      ]),
      'unknown',
    );
    expect(report.owedKobo).toBe(0);
    expect(report.reversedFeeCount).toBe(1);
    expect(report.reversedKobo).toBe(1_075);
  });

  it('keeps refunds it cannot match to one charge as a note', () => {
    const report = runAudit(
      statement([
        ['2026-06-01', 'MOBILE TRF TO ADA', 3000],
        ['2026-06-01', 'NIP CHARGE', 10],
        ['2026-06-30', 'REFUND OF EXCESS CHARGES', 0, 500],
      ]),
      'unknown',
    );
    expect(report.owedKobo).toBe(1_000);
    expect(report.unmatchedRefundKobo).toBe(50_000);
  });

  it('does not treat a reversal or a refund of a transfer as a fee', () => {
    const rows = classifyAll(
      statement([
        ['2026-06-01', 'REVERSAL OF CREDIT NIP CHARGE', 10],
        ['2026-06-02', 'REVERSAL: TRANSFER TO ADA FAILED', 0, 3000],
      ]),
    );
    expect(rows.map((row) => row.kind)).toEqual(['other_debit', 'other_credit']);
  });
});

describe('refunds in the complaint letter', () => {
  it('asks the bank to deduct refunds it could not match', async () => {
    const { complaintLetter } = await import('../../src/domain/claim/complaintLetter.ts');
    const report = runAudit(
      statement([
        ['2026-06-01', 'MOBILE TRF TO ADA', 3000],
        ['2026-06-01', 'NIP CHARGE', 10],
        ['2026-06-30', 'REFUND OF EXCESS CHARGES', 0, 5],
      ]),
      'unknown',
    );
    const letter = complaintLetter(report, { fullName: 'Ada', bankName: 'Demo Bank', accountNumber: '' }, '2026-12-18');
    expect(letter).toContain('refunds of ₦5.00 for charges');
  });
});
