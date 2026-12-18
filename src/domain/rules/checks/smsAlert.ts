import { monthKey } from '../../dates.ts';
import { formatNaira, sumKobo } from '../../money.ts';
import { finding, groupBy } from '../helpers.ts';
import type { Rule } from '../rule.ts';
import { SOURCES } from '../sources.ts';

export const smsAlert: Rule = {
  id: 'sms-alert-review',
  check: (context) => {
    const fees = context.fees.filter((fee) => fee.feeKind === 'sms_alert');
    if (fees.length === 0) return [];

    const total = sumKobo(fees.map((fee) => fee.debit));
    const months = groupBy(fees, (fee) => monthKey(fee.date)).size;
    const latest = fees.reduce((last, fee) => (fee.date > last.date ? fee : last));
    return [
      finding({
        ruleId: 'sms-alert-review',
        severity: 'review',
        fee: latest,
        primaryId: 'sms-summary',
        title: 'SMS alert charges worth checking',
        explanation: `You paid ${formatNaira(total)} for SMS alerts across ${months} month${months === 1 ? '' : 's'}. Banks may only charge the actual cost of each SMS. Ask your bank to show how this was calculated.`,
        amountKobo: total,
        evidence: fees.map((fee) => fee.id),
        source: latest.date >= '2026-05-01' ? SOURCES.sms2026 : SOURCES.sms2020,
      }),
    ];
  },
};
