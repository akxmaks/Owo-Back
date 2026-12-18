import type { Finding, Severity } from '../audit/finding.ts';
import { isWithin, type IsoDate } from '../dates.ts';
import { shareOf, sumKobo, type Kobo } from '../money.ts';
import type { ClassifiedTransaction, FeeKind, FeeTransaction } from '../transaction.ts';
import type { AuditContext } from './rule.ts';
import type { SourceRef } from './sources.ts';

export const VAT_RATE = 0.075;
export const TOLERANCE_KOBO = 1;

export function feesInRange(
  context: AuditContext,
  kinds: readonly FeeKind[],
  from: IsoDate,
  to: IsoDate | null,
): FeeTransaction[] {
  return context.fees.filter((fee) => kinds.includes(fee.feeKind) && isWithin(fee.date, from, to));
}

export function parentOf(context: AuditContext, fee: FeeTransaction): ClassifiedTransaction | null {
  return fee.parentId ? (context.byId.get(fee.parentId) ?? null) : null;
}

export function linkedVat(context: AuditContext, fee: FeeTransaction): readonly FeeTransaction[] {
  return context.vatByParent.get(fee.id) ?? [];
}

export function owedWithVat(
  context: AuditContext,
  fee: FeeTransaction,
  excess: Kobo,
): { amount: Kobo; evidence: string[] } {
  const vat = linkedVat(context, fee);
  const vatShare = sumKobo(vat.map((row) => shareOf(row.debit, excess, fee.debit)));
  return { amount: excess + vatShare, evidence: [fee.id, ...vat.map((row) => row.id)] };
}

export function withVat(amount: Kobo): Kobo {
  return Math.round(amount * (1 + VAT_RATE));
}

export function finding(input: {
  ruleId: string;
  severity: Severity;
  fee: Pick<FeeTransaction, 'feeKind' | 'date'>;
  primaryId: string;
  title: string;
  explanation: string;
  amountKobo: Kobo;
  evidence: string[];
  source: SourceRef;
}): Finding {
  return {
    id: `${input.ruleId}:${input.primaryId}`,
    ruleId: input.ruleId,
    severity: input.severity,
    feeKind: input.fee.feeKind,
    date: input.fee.date,
    title: input.title,
    explanation: input.explanation,
    primaryId: input.primaryId,
    amountKobo: input.amountKobo,
    evidence: input.evidence,
    source: input.source,
  };
}

export function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}
