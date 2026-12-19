import { describe, expect, it } from 'vitest';
import { judgeAlerts } from '../../src/features/alerts/judgeAlerts.ts';
import { SAMPLE_ALERTS } from '../../src/features/alerts/sampleAlerts.ts';
import { parseAlert, parseAlerts, splitAlerts } from '../../src/parsing/alerts/parseAlerts.ts';

const TODAY = '2026-12-20';

describe('splitAlerts', () => {
  it('splits alerts on blank lines', () => {
    expect(splitAlerts(SAMPLE_ALERTS)).toHaveLength(7);
  });

  it('splits one-line alerts pasted without blank lines', () => {
    const text = [
      'Debit: 2001****345 NGN 5,000.00 NIP TRF 18-DEC-2026 14:31 Bal: NGN 40,000.00',
      'Debit: 2001****345 NGN 10.75 NIP CHARGE 18-DEC-2026 14:31 Bal: NGN 39,989.25',
    ].join('\n');
    expect(splitAlerts(text)).toHaveLength(2);
  });

  it('splits multi-line alerts pasted back to back', () => {
    const text = [
      'Debit',
      'Amt:NGN5,000.00',
      'Acc:012**789',
      'Desc:MOB TRF TO JOHN',
      'Time:18/12/2026 14:31',
      'Avail Bal:NGN40,000.00',
      'Debit',
      'Amt:NGN10.75',
      'Acc:012**789',
      'Desc:TRF CHARGE',
      'Time:18/12/2026 14:31',
    ].join('\n');
    const alerts = splitAlerts(text);
    expect(alerts).toHaveLength(2);
    expect(alerts[1]).toContain('NGN10.75');
  });
});

describe('parseAlert', () => {
  it('reads a labelled debit alert and ignores the balance and account', () => {
    const alert = parseAlert('Acct: 012****789\nAmt: NGN10.75 DR\nDesc: NIP CHARGE + VAT\nAvail Bal: NGN45,000.00\nDate: 18-12-2026 09:14', 1, TODAY);
    expect(alert.transaction).toMatchObject({ date: '2026-12-18', debit: 1075, credit: 0, narration: 'NIP CHARGE + VAT' });
    expect(alert.dateFound).toBe(true);
  });

  it('reads the direction from a header word', () => {
    const alert = parseAlert('Credit\nAmt:NGN25,000.00\nAcc:012**789\nDesc:TRF FROM MUSA\nTime:19/12/2026 15:02', 1, TODAY);
    expect(alert.transaction).toMatchObject({ date: '2026-12-19', credit: 2_500_000, debit: 0, narration: 'TRF FROM MUSA' });
  });

  it('reads one-line alerts without labels', () => {
    const alert = parseAlert('Debit: 2001****345 NGN 5,000.00 NIP TRF 18-DEC-2026 14:31 Bal: NGN 40,000.00', 1, TODAY);
    expect(alert.transaction).toMatchObject({ date: '2026-12-18', debit: 500_000 });
    expect(alert.transaction?.narration).toContain('NIP TRF');
  });

  it('reads app notifications', () => {
    const alert = parseAlert('You sent ₦3,000.00 to JOHN DOE on 18 Dec 2026', 1, TODAY);
    expect(alert.transaction).toMatchObject({ date: '2026-12-18', debit: 300_000 });
  });

  it('uses today when the alert has no date', () => {
    const alert = parseAlert('Amt: NGN26.88 DR\nDesc: EMAIL ALERT CHARGES', 1, TODAY);
    expect(alert.dateFound).toBe(false);
    expect(alert.transaction?.date).toBe(TODAY);
  });

  it('returns no transaction when there is no amount', () => {
    expect(parseAlert('Dear customer, your account was debited', 1, TODAY).transaction).toBeNull();
  });
});

describe('judgeAlerts', () => {
  it('judges every sample alert against the rule of its day', () => {
    const judgement = judgeAlerts(parseAlerts(SAMPLE_ALERTS, TODAY));
    expect(judgement.verdicts.map((verdict) => verdict.tone)).toEqual(['owed', 'context', 'owed', 'context', 'fine', 'context', 'owed']);
    expect(judgement.owedKobo).toBe(1075 + 5000 + 2688);
    expect(judgement.owedCount).toBe(3);
  });

  it('asks for the transfer alert when a fee comes alone', () => {
    const judgement = judgeAlerts(parseAlerts('Amt: NGN10.75 DR\nDesc: NIP CHARGE + VAT\nDate: 18-12-2026', TODAY));
    expect(judgement.verdicts[0]).toMatchObject({ tone: 'unknown', headline: 'Not enough to check' });
    expect(judgement.owedKobo).toBe(0);
  });

  it('marks alerts it cannot read', () => {
    const judgement = judgeAlerts(parseAlerts('hello there', TODAY));
    expect(judgement.verdicts[0]).toMatchObject({ tone: 'unread' });
  });
});
