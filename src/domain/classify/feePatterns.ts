import type { FeeKind, MovementKind } from '../transaction.ts';

export interface FeePattern {
  kind: FeeKind;
  pattern: RegExp;
}

export const FEE_PATTERNS: readonly FeePattern[] = [
  { kind: 'vat', pattern: /\b(vat|value\s*added\s*tax)\b/i },
  { kind: 'stamp_duty', pattern: /\bstamp\s*duty\b|\bs\/duty\b/i },
  { kind: 'emtl', pattern: /\bemtl\b|electronic\s*money\s*transfer\s*levy|\be-?levy\b/i },
  { kind: 'email_alert', pattern: /\be-?mail\s*(alert|notification)s?\b/i },
  { kind: 'sms_alert', pattern: /\bsms\b.*\b(alert|charge|notification|fee)s?\b|\b(alert|notification)\s*charges?\b/i },
  {
    kind: 'card_maintenance',
    pattern: /\b(debit\s*)?card\s*(maint\w*|mgt|management|maintenance)\b|\bmaint\w*\s*fee\s*(on\s*)?card\b/i,
  },
  {
    kind: 'account_maintenance',
    pattern: /\b(a\/?c|acct|account)\s*maint\w*\b|\bcamf\b|\bcot\b|\bmaintenance\s*fee\b|\bmgt\s*fee\b/i,
  },
  { kind: 'atm_fee', pattern: /\batm\b.*\b(fee|charge|commission)s?\b|\bremote\s*on[-\s]?us\b/i },
  {
    kind: 'transfer_fee',
    pattern: /\b(nip|nibss|trf|transfer|eft|instant\s*payment)\b.*\b(charge|fee|commission|comm)s?\b|\b(charge|fee|commission|comm)s?\b.*\b(nip|nibss|trf|transfer|eft)\b/i,
  },
  { kind: 'other_fee', pattern: /\b(charge|charges|commission|levy)\b/i },
];

export const MOVEMENT_PATTERNS: readonly { kind: MovementKind; pattern: RegExp }[] = [
  { kind: 'atm', pattern: /\batm\b|\bcash\s*w(ith)?d(rawa)?l\b|\bwdl\b/i },
  { kind: 'pos', pattern: /\bpos\b|\bweb\s*purchase\b|\bpurchase\b|\bmerchant\b/i },
];

export const VAT_INCLUDED = /(\+|&|\band\b|\bincl\w*\.?|\bwith)\s*(of\s*)?vat\b/i;

export const REVERSAL_WORDS = /\b(rev|reversal|reversed|rvsl|rvs|refund|refunded|reimburse\w*)\b/i;

export const FEE_WORDS = /\b(charges?|fees?|comm(ission)?|levy|duty|vat|sms|alerts?|maint\w*|cot|camf|emtl)\b/i;

export const TRANSFER_WORDS = /\b(nip|nibss|trf|transfer|tfr|ft|mobile|ussd|instant|from|to)\b/i;

export const MAX_FEE_KOBO: Readonly<Record<FeeKind, number>> = {
  transfer_fee: 50_000,
  vat: 100_000,
  stamp_duty: 20_000,
  emtl: 20_000,
  sms_alert: 300_000,
  email_alert: 100_000,
  card_maintenance: 300_000,
  account_maintenance: Number.POSITIVE_INFINITY,
  atm_fee: 200_000,
  other_fee: 1_000_000,
};
