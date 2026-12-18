import type { ClassifiedTransaction, FeeKind, FeeTransaction, LinkConfidence } from '../transaction.ts';
import { isFee } from '../transaction.ts';

type Candidate = ClassifiedTransaction['kind'] | FeeKind;

const FEE_SOURCE_KINDS: readonly FeeKind[] = [
  'transfer_fee',
  'sms_alert',
  'email_alert',
  'card_maintenance',
  'account_maintenance',
  'atm_fee',
  'other_fee',
];

const PARENT_KINDS: Partial<Record<FeeKind, readonly Candidate[]>> = {
  transfer_fee: ['transfer_out', 'pos', 'other_debit'],
  stamp_duty: ['transfer_out', 'pos', 'other_debit', 'transfer_in', 'other_credit'],
  emtl: ['transfer_in', 'other_credit'],
  atm_fee: ['atm'],
  vat: FEE_SOURCE_KINDS,
};

const ADJACENT_WINDOW = 4;
const REFERENCE_TOKEN = /[A-Z0-9]*\d[A-Z0-9]{7,}/gi;

function candidateKind(transaction: ClassifiedTransaction): Candidate {
  return isFee(transaction) ? transaction.feeKind : transaction.kind;
}

function referenceTokens(narration: string): string[] {
  return (narration.match(REFERENCE_TOKEN) ?? []).map((token) => token.toUpperCase());
}

function isNewestFirst(transactions: readonly ClassifiedTransaction[]): boolean {
  const first = transactions[0];
  const last = transactions[transactions.length - 1];
  return Boolean(first && last && first.date > last.date);
}

function findParent(
  fee: FeeTransaction,
  index: number,
  transactions: readonly ClassifiedTransaction[],
  newestFirst: boolean,
): { parentId: string; confidence: LinkConfidence } | null {
  const allowed = PARENT_KINDS[fee.feeKind];
  if (!allowed) return null;

  const fits = (other: ClassifiedTransaction, otherIndex: number) =>
    otherIndex !== index && allowed.includes(candidateKind(other));

  const tokens = referenceTokens(fee.narration);
  if (tokens.length > 0) {
    const byReference = transactions
      .map((other, otherIndex) => ({ other, otherIndex }))
      .filter(({ other, otherIndex }) => fits(other, otherIndex) && other.date === fee.date)
      .filter(({ other }) => tokens.some((token) => other.narration.toUpperCase().includes(token)))
      .sort((a, b) => Math.abs(a.otherIndex - index) - Math.abs(b.otherIndex - index))[0];
    if (byReference) return { parentId: byReference.other.id, confidence: 'reference' };
  }

  const before = newestFirst ? 1 : -1;
  for (let distance = 1; distance <= ADJACENT_WINDOW; distance += 1) {
    for (const step of [before * distance, -before * distance]) {
      const other = transactions[index + step];
      if (other && other.date === fee.date && fits(other, index + step)) {
        return { parentId: other.id, confidence: 'adjacent' };
      }
    }
  }
  return null;
}

export function linkFees(transactions: readonly ClassifiedTransaction[]): ClassifiedTransaction[] {
  const newestFirst = isNewestFirst(transactions);
  return transactions.map((transaction, index) => {
    if (!isFee(transaction)) return transaction;
    const parent = findParent(transaction, index, transactions, newestFirst);
    return parent
      ? { ...transaction, parentId: parent.parentId, linkConfidence: parent.confidence }
      : transaction;
  });
}
