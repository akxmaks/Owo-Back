import { formatQuarter, quarterKey } from '../../dates.ts';
import { formatNaira, naira, sumKobo } from '../../money.ts';
import { finding, feesInRange, groupBy, owedWithVat, TOLERANCE_KOBO } from '../helpers.ts';
import type { Rule } from '../rule.ts';
import { GUIDE_2020_FROM, GUIDE_2020_TO, GUIDE_2026_FROM, SOURCES } from '../sources.ts';

const SAVINGS_QUARTER_CAP = naira(50);

export const cardMaintenance2026: Rule = {
  id: 'card-maintenance-2026',
  check: (context) =>
    feesInRange(context, ['card_maintenance'], GUIDE_2026_FROM, null).map((fee) => {
      const { amount, evidence } = owedWithVat(context, fee, fee.debit);
      return finding({
        ruleId: 'card-maintenance-2026',
        severity: 'overcharge',
        fee,
        primaryId: fee.id,
        title: 'Card maintenance fee is no longer allowed',
        explanation: `${formatNaira(fee.debit)} was charged for card maintenance. Since 1 May 2026 banks may not charge maintenance on naira cards.`,
        amountKobo: amount,
        evidence,
        source: SOURCES.card2026,
      });
    }),
};

export const cardMaintenance2020: Rule = {
  id: 'card-maintenance-2020',
  check: (context) => {
    const fees = feesInRange(context, ['card_maintenance'], GUIDE_2020_FROM, GUIDE_2020_TO);

    if (context.accountType === 'current') {
      return fees.map((fee) => {
        const { amount, evidence } = owedWithVat(context, fee, fee.debit);
        return finding({
          ruleId: 'card-maintenance-2020',
          severity: 'overcharge',
          fee,
          primaryId: fee.id,
          title: 'Card maintenance fee on a current account',
          explanation: `${formatNaira(fee.debit)} was charged for card maintenance. Cards linked to current accounts carry no maintenance fee.`,
          amountKobo: amount,
          evidence,
          source: SOURCES.card2020,
        });
      });
    }

    return [...groupBy(fees, (fee) => quarterKey(fee.date))].flatMap(([quarter, quarterFees]) => {
      const charged = sumKobo(quarterFees.map((fee) => fee.debit));
      const excess = charged - SAVINGS_QUARTER_CAP;
      if (excess <= TOLERANCE_KOBO) return [];

      const parts = quarterFees.map((fee) => owedWithVat(context, fee, Math.round((excess * fee.debit) / charged)));
      const first = quarterFees[0]!;
      return [
        finding({
          ruleId: 'card-maintenance-2020',
          severity: 'overcharge',
          fee: first,
          primaryId: `card-${quarter}`,
          title: 'Card maintenance above ₦50 per quarter',
          explanation: `${formatNaira(charged)} was charged for card maintenance in ${formatQuarter(quarter)}. The maximum is ₦50 per quarter.`,
          amountKobo: sumKobo(parts.map((part) => part.amount)),
          evidence: parts.flatMap((part) => part.evidence),
          source: SOURCES.card2020,
        }),
      ];
    });
  },
};
