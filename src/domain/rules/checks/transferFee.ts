import { formatNaira, naira, type Kobo } from '../../money.ts';
import { finding, feesInRange, linkedVat, owedWithVat, parentOf, TOLERANCE_KOBO, withVat } from '../helpers.ts';
import type { Rule } from '../rule.ts';
import type { SourceRef } from '../sources.ts';

interface TransferFeeConfig {
  ruleId: string;
  from: string;
  to: string | null;
  limitFor: (transferAmount: Kobo) => Kobo;
  source: SourceRef;
}

export function transferFeeRule(config: TransferFeeConfig): Rule {
  return {
    id: config.ruleId,
    check: (context) =>
      feesInRange(context, ['transfer_fee'], config.from, config.to).flatMap((fee) => {
        const parent = parentOf(context, fee);
        if (!parent || parent.debit <= 0) return [];

        const limit = config.limitFor(parent.debit);
        const separateVat = linkedVat(context, fee).length > 0;
        const allowed = separateVat ? limit : withVat(limit);
        if (fee.debit <= allowed + TOLERANCE_KOBO) return [];

        const { amount, evidence } = owedWithVat(context, fee, fee.debit - allowed);
        const limitText = limit === 0 ? 'free' : `${formatNaira(limit)}`;
        return [
          finding({
            ruleId: config.ruleId,
            severity: 'overcharge',
            fee,
            primaryId: fee.id,
            title: 'Transfer fee above the CBN limit',
            explanation: `${formatNaira(fee.debit)} was charged on a ${formatNaira(parent.debit)} transfer. The limit for this amount is ${limitText}.`,
            amountKobo: amount,
            evidence: [parent.id, ...evidence],
            source: config.source,
          }),
        ];
      }),
  };
}

export function limit2020(amount: Kobo): Kobo {
  if (amount <= naira(5_000)) return naira(10);
  if (amount <= naira(50_000)) return naira(25);
  return naira(50);
}

export function limit2026(amount: Kobo): Kobo {
  if (amount <= naira(5_000)) return 0;
  if (amount <= naira(50_000)) return naira(10);
  return naira(50);
}
