import { classifyAll } from '../classify/classifyTransaction.ts';
import { linkFees } from '../link/linkFees.ts';
import { sumKobo, type Kobo } from '../money.ts';
import { RULES } from '../rules/ruleSet.ts';
import type { AuditContext, Rule } from '../rules/rule.ts';
import {
  FEE_KINDS,
  isFee,
  type AccountType,
  type ClassifiedTransaction,
  type FeeKind,
  type FeeTransaction,
  type Transaction,
} from '../transaction.ts';
import { countsTowardOwed, type AuditReport, type Finding } from './finding.ts';

const SEVERITY_ORDER = { overcharge: 0, duplicate: 1, review: 2 } as const;

export function buildContext(transactions: readonly ClassifiedTransaction[], accountType: AccountType): AuditContext {
  const fees = transactions.filter(isFee);
  const vatByParent = new Map<string, FeeTransaction[]>();
  for (const vat of fees.filter((fee) => fee.feeKind === 'vat' && fee.parentId)) {
    vatByParent.set(vat.parentId!, [...(vatByParent.get(vat.parentId!) ?? []), vat]);
  }
  return {
    transactions,
    byId: new Map(transactions.map((row) => [row.id, row])),
    fees,
    vatByParent,
    accountType,
  };
}

function owedTotal(findings: readonly Finding[]): Kobo {
  const owedByPrimary = new Map<string, Kobo>();
  for (const item of findings.filter(countsTowardOwed)) {
    owedByPrimary.set(item.primaryId, Math.max(owedByPrimary.get(item.primaryId) ?? 0, item.amountKobo));
  }
  return sumKobo([...owedByPrimary.values()]);
}

function totalsByFeeKind(fees: readonly FeeTransaction[]): Record<FeeKind, Kobo> {
  const totals = Object.fromEntries(FEE_KINDS.map((kind) => [kind, 0])) as Record<FeeKind, Kobo>;
  for (const fee of fees) totals[fee.feeKind] += fee.debit;
  return totals;
}

export function auditClassified(
  transactions: readonly ClassifiedTransaction[],
  accountType: AccountType,
  rules: readonly Rule[] = RULES,
): AuditReport {
  const context = buildContext(transactions, accountType);
  const findings = rules
    .flatMap((rule) => rule.check(context))
    .sort((a, b) => a.date.localeCompare(b.date) || SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  const dates = transactions.map((row) => row.date).sort();

  return {
    period: { from: dates[0] ?? '', to: dates[dates.length - 1] ?? '' },
    transactionCount: transactions.length,
    feeCount: context.fees.length,
    totalFeesKobo: sumKobo(context.fees.map((fee) => fee.debit)),
    owedKobo: owedTotal(findings),
    reviewKobo: sumKobo(findings.filter((item) => item.severity === 'review').map((item) => item.amountKobo)),
    byFeeKind: totalsByFeeKind(context.fees),
    findings,
  };
}

export function prepareTransactions(transactions: readonly Transaction[]): ClassifiedTransaction[] {
  return linkFees(classifyAll(transactions));
}

export function runAudit(transactions: readonly Transaction[], accountType: AccountType): AuditReport {
  return auditClassified(prepareTransactions(transactions), accountType);
}
