import { formatNaira, naira } from '../../money.ts';
import { finding, feesInRange, owedWithVat, parentOf } from '../helpers.ts';
import type { Rule } from '../rule.ts';
import { EMTL_TO, GUIDE_2020_FROM, SOURCES, STAMP_DUTY_FROM } from '../sources.ts';

const LEVY_THRESHOLD = naira(10_000);

export const transferLevy2026: Rule = {
  id: 'transfer-levy-2026',
  check: (context) =>
    feesInRange(context, ['stamp_duty', 'emtl'], STAMP_DUTY_FROM, null).flatMap((fee) => {
      const parent = parentOf(context, fee);
      if (!parent) return [];

      const chargedToReceiver = parent.credit > 0;
      const belowThreshold = parent.debit > 0 && parent.debit < LEVY_THRESHOLD;
      if (!chargedToReceiver && !belowThreshold) return [];

      const { amount, evidence } = owedWithVat(context, fee, fee.debit);
      const explanation = chargedToReceiver
        ? `${formatNaira(fee.debit)} stamp duty was taken from money you received. Since 1 January 2026 the sender pays it.`
        : `${formatNaira(fee.debit)} stamp duty was charged on a ${formatNaira(parent.debit)} transfer. Transfers below ₦10,000 are exempt.`;

      return [
        finding({
          ruleId: 'transfer-levy-2026',
          severity: 'overcharge',
          fee,
          primaryId: fee.id,
          title: chargedToReceiver ? 'Stamp duty charged to the receiver' : 'Stamp duty on a transfer below ₦10,000',
          explanation,
          amountKobo: amount,
          evidence: [parent.id, ...evidence],
          source: SOURCES.stampDuty,
        }),
      ];
    }),
};

export const transferLevy2020: Rule = {
  id: 'transfer-levy-2020',
  check: (context) =>
    feesInRange(context, ['stamp_duty', 'emtl'], GUIDE_2020_FROM, EMTL_TO).flatMap((fee) => {
      const parent = parentOf(context, fee);
      if (!parent || parent.credit <= 0 || parent.credit >= LEVY_THRESHOLD) return [];

      const { amount, evidence } = owedWithVat(context, fee, fee.debit);
      return [
        finding({
          ruleId: 'transfer-levy-2020',
          severity: 'overcharge',
          fee,
          primaryId: fee.id,
          title: 'Transfer levy on money below ₦10,000',
          explanation: `${formatNaira(fee.debit)} levy was taken from ${formatNaira(parent.credit)} you received. The levy applies only from ₦10,000.`,
          amountKobo: amount,
          evidence: [parent.id, ...evidence],
          source: SOURCES.emtl,
        }),
      ];
    }),
};
