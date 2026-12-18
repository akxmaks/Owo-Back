import type { FeeKind, MovementKind } from '../transaction.ts';

export interface FeePattern {
  kind: FeeKind;
  pattern: RegExp;
}

const CHARGE = String.raw`(charges?|chrgs?|chgs?|fees?|commissions?|comms?)`;
const TRANSFER = String.raw`(nip|nibss|trf|tfr|transfer|eft|instant\s*payment)`;

function words(source: string): RegExp {
  return new RegExp(source, 'i');
}

export const FEE_PATTERNS: readonly FeePattern[] = [
  { kind: 'vat', pattern: /\b(vat|value\s*added\s*tax)\b/i },
  { kind: 'stamp_duty', pattern: /\bstamp\s*(duty|dty)\b|\bs\/duty\b/i },
  {
    kind: 'emtl',
    pattern: /\bemtl\b|\belect\w*\s*money\s*tr\w*\s*levy|\bemt\s*levy\b|\be-?levy\b/i,
  },
  { kind: 'email_alert', pattern: /\be-?mail\s*(alert|notification)s?\b/i },
  {
    kind: 'sms_alert',
    pattern: words(String.raw`\bsms\b.*\b(alerts?|notifications?|${CHARGE})\b|\b(alert|notification)\s*${CHARGE}\b`),
  },
  {
    kind: 'card_maintenance',
    pattern: /\b(debit\s*)?card\s*(maint\w*|mgt|management|maintenance)\b|\bmaint\w*\s*fee\s*(on\s*)?card\b/i,
  },
  {
    kind: 'account_maintenance',
    pattern: /\b(a\/?c|acct|account)\s*maint\w*\b|\bcamf\b|\bcot\b|\bmaintenance\s*fee\b|\bmgt\s*fee\b/i,
  },
  { kind: 'atm_fee', pattern: words(String.raw`\batm\b.*\b${CHARGE}\b|\bremote\s*on[-\s]?us\b`) },
  {
    kind: 'transfer_fee',
    pattern: words(String.raw`\b${TRANSFER}\b.*\b${CHARGE}\b|\b${CHARGE}\b.*\b${TRANSFER}\b`),
  },
  { kind: 'other_fee', pattern: words(String.raw`\b(charges?|chrgs?|chgs?|commissions?|levy)\b`) },
];

export const MOVEMENT_PATTERNS: readonly { kind: MovementKind; pattern: RegExp }[] = [
  { kind: 'atm', pattern: /\batm\b|\bcash\s*w(ith)?d(rawa)?l\b|\bwdl\b/i },
  { kind: 'pos', pattern: /\bpos\b|\bweb\s*purchase\b|\bpurchase\b|\bmerchant\b/i },
];

export const VAT_INCLUDED = /(\+|&|\band\b|\bincl\w*\.?|\bwith)\s*(of\s*)?vat\b/i;

export const REVERSAL_WORDS = /\b(rev|reversal|reversed|rvsl|rvs|refund|refunded|reimburse\w*)\b/i;

export const FEE_WORDS = /\b(charges?|chrgs?|chgs?|fees?|comm(ission)?s?|levy|duty|vat|sms|alerts?|maint\w*|cot|camf|emtl)\b/i;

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
