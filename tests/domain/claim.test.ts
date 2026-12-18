import { describe, expect, it } from 'vitest';
import { buildContext, prepareTransactions, runAudit } from '../../src/domain/audit/runAudit.ts';
import { complaintLetter, maskAccountNumber } from '../../src/domain/claim/complaintLetter.ts';
import { evidenceCsv } from '../../src/domain/claim/evidenceCsv.ts';
import { reminderIcs } from '../../src/domain/claim/reminderIcs.ts';
import { statement } from './fixtures.ts';

const rows = statement([
  ['2026-06-01', 'MOBILE TRF TO ADA, "school"', 3000],
  ['2026-06-01', 'NIP CHARGE', 10],
  ['2026-06-30', 'SMS ALERT CHARGES', 120],
]);

const report = runAudit(rows, 'savings');
const details = { fullName: 'Ngozi Adeyemi', bankName: 'Demo Bank', accountNumber: '0123456789' };

describe('claim documents', () => {
  it('masks the account number', () => {
    expect(maskAccountNumber('0123456789')).toBe('******6789');
  });

  it('writes a letter with the total, each rule and the 30-day deadline', () => {
    const letter = complaintLetter(report, details, '2026-12-18');
    expect(letter).toContain('Refund ₦10.00 to my account.');
    expect(letter).toContain('7.2.2 Inter-bank transfers');
    expect(letter).toContain('17 January 2027');
    expect(letter).toContain('cpd@cbn.gov.ng');
    expect(letter).toContain('Explain in writing');
    expect(letter.endsWith('Ngozi Adeyemi')).toBe(true);
  });

  it('exports evidence as CSV with the refund on the charge row', () => {
    const csv = evidenceCsv(report, buildContext(prepareTransactions(rows), 'savings').byId);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('finding,type,row,date,narration,debit_ngn,credit_ngn,refund_ngn,rule_document,rule_section');
    expect(lines[1]).toContain(',transaction,2026-06-01,"MOBILE TRF TO ADA, ""school""",3000.00,0.00,,');
    expect(lines[2]).toContain(',charge,2026-06-01,NIP CHARGE,10.00,0.00,10.00,');
  });

  it('creates a calendar reminder 30 days after sending', () => {
    const ics = reminderIcs({ sentOn: '2026-12-18', bankName: 'Demo Bank', owedKobo: 1000, stamp: '20261218T120000Z' });
    expect(ics).toContain('DTSTART;VALUE=DATE:20270117');
    expect(ics).toContain('cpd@cbn.gov.ng');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });
});
