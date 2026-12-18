import type { AuditReport } from '../audit/finding.ts';
import { monthKey } from '../dates.ts';
import { sumKobo, type Kobo } from '../money.ts';
import { isActiveFee, type ClassifiedTransaction, type FeeKind, type FeeTransaction } from '../transaction.ts';

export type RecapGroup = 'transfer' | 'levy' | 'sms' | 'email' | 'card' | 'account' | 'atm' | 'other';

export interface RecapTotal {
  group: RecapGroup;
  kobo: Kobo;
  count: number;
}

export interface Recap {
  from: string;
  to: string;
  days: number;
  transactionCount: number;
  chargeCount: number;
  totalFeesKobo: Kobo;
  owedKobo: Kobo;
  flaggedCount: number;
  topMonth: { month: string; kobo: Kobo } | null;
  topGroup: RecapTotal | null;
  smsKobo: Kobo;
}

const GROUP_OF: Record<Exclude<FeeKind, 'vat'>, RecapGroup> = {
  transfer_fee: 'transfer',
  stamp_duty: 'levy',
  emtl: 'levy',
  sms_alert: 'sms',
  email_alert: 'email',
  card_maintenance: 'card',
  account_maintenance: 'account',
  atm_fee: 'atm',
  other_fee: 'other',
};

const DAY_MS = 86_400_000;

function groupOf(fee: FeeTransaction, byId: ReadonlyMap<string, FeeTransaction>): RecapGroup {
  if (fee.feeKind !== 'vat') return GROUP_OF[fee.feeKind];
  const parent = fee.parentId ? byId.get(fee.parentId) : undefined;
  return parent && parent.feeKind !== 'vat' ? GROUP_OF[parent.feeKind] : 'other';
}

function largest<T>(items: readonly T[], value: (item: T) => number): T | null {
  return items.reduce<T | null>((best, item) => (best === null || value(item) > value(best) ? item : best), null);
}

export function buildRecap(transactions: readonly ClassifiedTransaction[], report: AuditReport): Recap {
  const fees = transactions.filter(isActiveFee);
  const byId = new Map(fees.map((fee) => [fee.id, fee]));
  const charges = fees.filter((fee) => fee.feeKind !== 'vat');

  const totals = new Map<RecapGroup, RecapTotal>();
  for (const fee of fees) {
    const group = groupOf(fee, byId);
    const total = totals.get(group) ?? { group, kobo: 0, count: 0 };
    total.kobo += fee.debit;
    if (fee.feeKind !== 'vat') total.count += 1;
    totals.set(group, total);
  }

  const months = new Map<string, Kobo>();
  for (const fee of fees) months.set(monthKey(fee.date), (months.get(monthKey(fee.date)) ?? 0) + fee.debit);
  const topMonth = largest([...months.entries()], ([, kobo]) => kobo);

  const { from, to } = report.period;
  const days = from && to ? Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1 : 0;
  const flagged = new Set(report.findings.filter((item) => item.severity !== 'review').map((item) => item.primaryId));

  return {
    from,
    to,
    days,
    transactionCount: report.transactionCount,
    chargeCount: charges.length,
    totalFeesKobo: sumKobo(fees.map((fee) => fee.debit)),
    owedKobo: report.owedKobo,
    flaggedCount: flagged.size,
    topMonth: topMonth ? { month: topMonth[0], kobo: topMonth[1] } : null,
    topGroup: largest([...totals.values()].filter((total) => total.group !== 'other'), (total) => total.kobo),
    smsKobo: totals.get('sms')?.kobo ?? 0,
  };
}
