import { feeKindOfText } from '../classify/classifyTransaction.ts';
import { FEE_WORDS, REVERSAL_WORDS } from '../classify/feePatterns.ts';
import { addDays } from '../dates.ts';
import { sumKobo } from '../money.ts';
import { isFee, type ClassifiedTransaction, type FeeTransaction } from '../transaction.ts';

const WINDOW_DAYS = 90;
const TOLERANCE_KOBO = 1;

interface Candidate {
  fee: FeeTransaction;
  covers: FeeTransaction[];
}

export function isFeeRefund(transaction: ClassifiedTransaction): boolean {
  return transaction.credit > 0 && REVERSAL_WORDS.test(transaction.narration) && FEE_WORDS.test(transaction.narration);
}

function vatByParent(fees: readonly FeeTransaction[]): Map<string, FeeTransaction[]> {
  const result = new Map<string, FeeTransaction[]>();
  for (const vat of fees.filter((fee) => fee.feeKind === 'vat' && fee.parentId)) {
    result.set(vat.parentId!, [...(result.get(vat.parentId!) ?? []), vat]);
  }
  return result;
}

function sameAmount(a: number, b: number): boolean {
  return Math.abs(a - b) <= TOLERANCE_KOBO;
}

export function matchReversals(transactions: readonly ClassifiedTransaction[]): ClassifiedTransaction[] {
  const fees = transactions.filter(isFee);
  const vats = vatByParent(fees);
  const reversed = new Map<string, string>();
  const refunds = transactions
    .filter(isFeeRefund)
    .sort((a, b) => a.date.localeCompare(b.date) || a.rowIndex - b.rowIndex);

  for (const refund of refunds) {
    const kind = feeKindOfText(refund.narration);
    const earliest = addDays(refund.date, -WINDOW_DAYS);
    const candidates: Candidate[] = fees
      .filter((fee) => !reversed.has(fee.id) && fee.date <= refund.date && fee.date >= earliest)
      .flatMap((fee): Candidate[] => {
        if (sameAmount(fee.debit, refund.credit)) return [{ fee, covers: [fee] }];
        const linked = (vats.get(fee.id) ?? []).filter((vat) => !reversed.has(vat.id));
        const total = fee.debit + sumKobo(linked.map((vat) => vat.debit));
        return linked.length > 0 && sameAmount(total, refund.credit) ? [{ fee, covers: [fee, ...linked] }] : [];
      })
      .sort(
        (a, b) =>
          Number(b.fee.feeKind === kind) - Number(a.fee.feeKind === kind) || b.fee.date.localeCompare(a.fee.date),
      );
    for (const fee of candidates[0]?.covers ?? []) reversed.set(fee.id, refund.id);
  }

  return transactions.map((transaction) =>
    isFee(transaction) && reversed.has(transaction.id) ? { ...transaction, reversedBy: reversed.get(transaction.id)! } : transaction,
  );
}
