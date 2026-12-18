import { formatNaira, sumKobo } from '../../money.ts';
import type { FeeKind, FeeTransaction } from '../../transaction.ts';
import { finding, groupBy, owedWithVat } from '../helpers.ts';
import type { Rule } from '../rule.ts';
import { SOURCES, type SourceRef } from '../sources.ts';

const PER_TRANSACTION: readonly FeeKind[] = ['transfer_fee', 'stamp_duty', 'emtl', 'atm_fee'];

const LABEL: Partial<Record<FeeKind, string>> = {
  transfer_fee: 'transfer fee',
  stamp_duty: 'stamp duty',
  emtl: 'transfer levy',
  atm_fee: 'ATM fee',
};

function sourceFor(kind: FeeKind, date: string): SourceRef {
  if (kind === 'stamp_duty' || kind === 'emtl') return date >= '2026-01-01' ? SOURCES.stampDuty : SOURCES.emtl;
  return date >= '2026-05-01' ? SOURCES.transfer2026 : SOURCES.transfer2020;
}

function duplicateKey(fee: FeeTransaction): string | null {
  return PER_TRANSACTION.includes(fee.feeKind) && fee.parentId ? `${fee.feeKind}|${fee.parentId}` : null;
}

export const duplicateFee: Rule = {
  id: 'duplicate-fee',
  check: (context) => {
    const keyed = context.fees.filter((fee) => duplicateKey(fee) !== null);
    return [...groupBy(keyed, (fee) => duplicateKey(fee)!)]
      .filter(([, group]) => group.length > 1)
      .flatMap(([, group]) =>
        group.slice(1).map((extra) => {
          const { amount, evidence } = owedWithVat(context, extra, extra.debit);
          const label = LABEL[extra.feeKind] ?? 'fee';
          return finding({
            ruleId: 'duplicate-fee',
            severity: 'duplicate',
            fee: extra,
            primaryId: extra.id,
            title: `Duplicate ${label}`,
            explanation: `The ${label} of ${formatNaira(extra.debit)} was charged ${group.length} times for the same transaction. Total charged: ${formatNaira(sumKobo(group.map((fee) => fee.debit)))}.`,
            amountKobo: amount,
            evidence: [group[0]!.id, ...evidence],
            source: sourceFor(extra.feeKind, extra.date),
          });
        }),
      );
  },
};
