import type { ClassifiedTransaction, FeeKind, MovementKind, Transaction } from '../transaction.ts';
import { FEE_PATTERNS, MAX_FEE_KOBO, MOVEMENT_PATTERNS, TRANSFER_WORDS } from './feePatterns.ts';

export function detectFeeKind(transaction: Transaction): FeeKind | null {
  if (transaction.debit <= 0 || transaction.credit > 0) return null;
  const match = FEE_PATTERNS.find(({ pattern }) => pattern.test(transaction.narration));
  if (!match) return null;
  return transaction.debit <= MAX_FEE_KOBO[match.kind] ? match.kind : null;
}

export function detectMovementKind(transaction: Transaction): MovementKind {
  const isDebit = transaction.debit > 0;
  if (isDebit) {
    const match = MOVEMENT_PATTERNS.find(({ pattern }) => pattern.test(transaction.narration));
    if (match) return match.kind;
    return TRANSFER_WORDS.test(transaction.narration) ? 'transfer_out' : 'other_debit';
  }
  return TRANSFER_WORDS.test(transaction.narration) ? 'transfer_in' : 'other_credit';
}

export function classifyTransaction(transaction: Transaction): ClassifiedTransaction {
  const feeKind = detectFeeKind(transaction);
  if (feeKind) return { ...transaction, kind: 'fee', feeKind, parentId: null, linkConfidence: null };
  return { ...transaction, kind: detectMovementKind(transaction) };
}

export function classifyAll(transactions: readonly Transaction[]): ClassifiedTransaction[] {
  return transactions.map(classifyTransaction);
}
