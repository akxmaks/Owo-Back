import { formatMonth, monthKey } from '../../dates.ts';
import { formatNaira, perMille, sumKobo } from '../../money.ts';
import { isMovement } from '../../transaction.ts';
import { finding, feesInRange, groupBy, owedWithVat, TOLERANCE_KOBO } from '../helpers.ts';
import type { AuditContext, Rule } from '../rule.ts';
import { GUIDE_2020_FROM, SOURCES } from '../sources.ts';

const THIRD_PARTY_DEBIT_KINDS = new Set(['transfer_out', 'pos', 'other_debit']);

function ratePerMille(month: string): number {
  if (month >= '2027-01') return 0;
  if (month >= '2026-05') return 0.5;
  return 1;
}

function thirdPartyDebits(context: AuditContext, month: string) {
  return sumKobo(
    context.transactions
      .filter(isMovement)
      .filter((row) => THIRD_PARTY_DEBIT_KINDS.has(row.kind) && monthKey(row.date) === month)
      .map((row) => row.debit),
  );
}

export const accountMaintenance: Rule = {
  id: 'account-maintenance',
  check: (context) => {
    const fees = feesInRange(context, ['account_maintenance'], GUIDE_2020_FROM, null);

    return [...groupBy(fees, (fee) => monthKey(fee.date))].flatMap(([month, monthFees]) => {
      const charged = sumKobo(monthFees.map((fee) => fee.debit));
      const rate = ratePerMille(month);
      const isSavings = context.accountType === 'savings';
      const cap = isSavings ? 0 : perMille(thirdPartyDebits(context, month), rate);
      const excess = charged - cap;
      if (excess <= TOLERANCE_KOBO) return [];

      const parts = monthFees.map((fee) => owedWithVat(context, fee, Math.round((excess * fee.debit) / charged)));
      const source = month >= '2026-05' ? SOURCES.camf2026 : SOURCES.camf2020;
      const explanation = isSavings
        ? `${formatNaira(charged)} was charged as account maintenance in ${formatMonth(month)}. This fee applies only to current accounts.`
        : `${formatNaira(charged)} was charged as account maintenance in ${formatMonth(month)}. At ₦${rate} per mille of ${formatNaira(thirdPartyDebits(context, month))} in debits that month, the most allowed is ${formatNaira(cap)}.`;

      return [
        finding({
          ruleId: 'account-maintenance',
          severity: 'overcharge',
          fee: monthFees[0]!,
          primaryId: `camf-${month}`,
          title: 'Account maintenance above the CBN cap',
          explanation,
          amountKobo: sumKobo(parts.map((part) => part.amount)),
          evidence: parts.flatMap((part) => part.evidence),
          source,
        }),
      ];
    });
  },
};
