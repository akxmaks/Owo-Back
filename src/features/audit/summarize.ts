import { countsTowardOwed, type AuditReport, type Finding, type Severity } from '../../domain/audit/finding.ts';
import { monthKey } from '../../domain/dates.ts';
import type { Kobo } from '../../domain/money.ts';
import { isActiveFee, isFee, type ClassifiedTransaction } from '../../domain/transaction.ts';

export interface FindingGroup {
  key: string;
  title: string;
  severity: Severity;
  findings: Finding[];
  amountKobo: Kobo;
}

export function groupFindings(findings: readonly Finding[]): FindingGroup[] {
  const groups = new Map<string, FindingGroup>();
  for (const item of findings) {
    const key = `${item.severity}|${item.title}`;
    const group = groups.get(key) ?? { key, title: item.title, severity: item.severity, findings: [], amountKobo: 0 };
    group.findings.push(item);
    group.amountKobo += item.amountKobo;
    groups.set(key, group);
  }
  const order = { overcharge: 0, duplicate: 1, review: 2 } as const;
  return [...groups.values()].sort((a, b) => order[a.severity] - order[b.severity] || b.amountKobo - a.amountKobo);
}

export type RowMark = 'overcharge' | 'duplicate' | 'review';

export function markedRows(report: AuditReport, byId: ReadonlyMap<string, ClassifiedTransaction>): Map<string, RowMark> {
  const marks = new Map<string, RowMark>();
  for (const item of report.findings) {
    for (const id of item.evidence) {
      const row = byId.get(id);
      if (!row || !isFee(row) || row.feeKind === 'vat') continue;
      if (!countsTowardOwed(item) && marks.has(id)) continue;
      marks.set(id, item.severity);
    }
  }
  return marks;
}

export interface MonthBar {
  month: string;
  feesKobo: Kobo;
  owedKobo: Kobo;
}

export function monthlyBars(report: AuditReport, transactions: readonly ClassifiedTransaction[]): MonthBar[] {
  const fees = new Map<string, Kobo>();
  for (const row of transactions.filter(isActiveFee)) fees.set(monthKey(row.date), (fees.get(monthKey(row.date)) ?? 0) + row.debit);

  const owedByPrimary = new Map<string, { month: string; amount: Kobo }>();
  for (const item of report.findings.filter(countsTowardOwed)) {
    const current = owedByPrimary.get(item.primaryId);
    if (!current || item.amountKobo > current.amount) owedByPrimary.set(item.primaryId, { month: monthKey(item.date), amount: item.amountKobo });
  }
  const owed = new Map<string, Kobo>();
  for (const { month, amount } of owedByPrimary.values()) owed.set(month, (owed.get(month) ?? 0) + amount);

  return [...fees.keys()].sort().map((month) => ({ month, feesKobo: fees.get(month) ?? 0, owedKobo: Math.min(owed.get(month) ?? 0, fees.get(month) ?? 0) }));
}

export function chargeCount(transactions: readonly ClassifiedTransaction[]): number {
  return transactions.filter((row) => isActiveFee(row) && row.feeKind !== 'vat').length;
}

export function flaggedChargeCount(marks: ReadonlyMap<string, RowMark>): number {
  return [...marks.values()].filter((mark) => mark !== 'review').length;
}
