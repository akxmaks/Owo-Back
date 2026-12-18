import type { ClassifiedTransaction, FeeKind, MovementKind, Transaction } from '../transaction.ts';
import { FEE_PATTERNS, MAX_FEE_KOBO, MOVEMENT_PATTERNS, REVERSAL_WORDS, TRANSFER_WORDS, VAT_INCLUDED } from './feePatterns.ts';

export function feeKindOfText(narration: string): FeeKind | null {
  const vatIncluded = VAT_INCLUDED.test(narration);
  return FEE_PATTERNS.find(({ kind, pattern }) => !(kind === 'vat' && vatIncluded) && pattern.test(narration))?.kind ?? null;
}

export function detectFeeKind(transaction: Transaction): FeeKind | null {
  if (transaction.debit <= 0 || transaction.credit > 0) return null;
  if (REVERSAL_WORDS.test(transaction.narration)) return null;
  const kind = feeKindOfText(transaction.narration);
  return kind && transaction.debit <= MAX_FEE_KOBO[kind] ? kind : null;
}

export function detectMovementKind(transaction: Transaction): MovementKind {
  const isDebit = transaction.debit > 0;
  if (REVERSAL_WORDS.test(transaction.narration)) return isDebit ? 'other_debit' : 'other_credit';
  if (isDebit) {
    const match = MOVEMENT_PATTERNS.find(({ pattern }) => pattern.test(transaction.narration));
    if (match) return match.kind;
    return TRANSFER_WORDS.test(transaction.narration) ? 'transfer_out' : 'other_debit';
  }
  return TRANSFER_WORDS.test(transaction.narration) ? 'transfer_in' : 'other_credit';
}

export function classifyTransaction(transaction: Transaction): ClassifiedTransaction {
  const feeKind = detectFeeKind(transaction);
  if (feeKind) return { ...transaction, kind: 'fee', feeKind, parentId: null, linkConfidence: null, reversedBy: null };
  return { ...transaction, kind: detectMovementKind(transaction) };
}

export function classifyAll(transactions: readonly Transaction[]): ClassifiedTransaction[] {
  return transactions.map(classifyTransaction);
}
