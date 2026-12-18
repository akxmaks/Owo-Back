import type { IsoDate } from './dates.ts';
import type { Kobo } from './money.ts';

export interface Transaction {
  id: string;
  date: IsoDate;
  narration: string;
  debit: Kobo;
  credit: Kobo;
  balance: Kobo | null;
  rowIndex: number;
}

export type FeeKind =
  | 'transfer_fee'
  | 'vat'
  | 'stamp_duty'
  | 'emtl'
  | 'sms_alert'
  | 'email_alert'
  | 'card_maintenance'
  | 'account_maintenance'
  | 'atm_fee'
  | 'other_fee';

export type MovementKind = 'transfer_out' | 'transfer_in' | 'pos' | 'atm' | 'other_debit' | 'other_credit';

export type LinkConfidence = 'reference' | 'adjacent';

export interface FeeTransaction extends Transaction {
  kind: 'fee';
  feeKind: FeeKind;
  parentId: string | null;
  linkConfidence: LinkConfidence | null;
  reversedBy: string | null;
}

export interface MovementTransaction extends Transaction {
  kind: MovementKind;
}

export type ClassifiedTransaction = FeeTransaction | MovementTransaction;

export type AccountType = 'savings' | 'current' | 'unknown';

export const FEE_KINDS: readonly FeeKind[] = [
  'transfer_fee',
  'vat',
  'stamp_duty',
  'emtl',
  'sms_alert',
  'email_alert',
  'card_maintenance',
  'account_maintenance',
  'atm_fee',
  'other_fee',
];

export function isFee(transaction: ClassifiedTransaction): transaction is FeeTransaction {
  return transaction.kind === 'fee';
}

export function isActiveFee(transaction: ClassifiedTransaction): transaction is FeeTransaction {
  return isFee(transaction) && transaction.reversedBy === null;
}

export function isMovement(transaction: ClassifiedTransaction): transaction is MovementTransaction {
  return transaction.kind !== 'fee';
}
