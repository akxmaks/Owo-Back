import { classifyAll } from '../classify/classifyTransaction.ts';
import { linkFees } from '../link/linkFees.ts';
import { isFeeRefund, matchReversals } from '../link/matchReversals.ts';
import { sumKobo, type Kobo } from '../money.ts';
import { RULES } from '../rules/ruleSet.ts';
import type { AuditContext, Rule } from '../rules/rule.ts';
import {
  FEE_KINDS,
  isActiveFee,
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
  const fees = transactions.filter(isActiveFee);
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

const PREFERRED_ON_TIE = { duplicate: 0, overcharge: 1, review: 2 } as const;

export function distinctFindings(findings: readonly Finding[]): Finding[] {
  const best = new Map<string, Finding>();
  for (const item of findings.filter(countsTowardOwed)) {
    const current = best.get(item.primaryId);
    const better =
      !current ||
      item.amountKobo > current.amountKobo ||
      (item.amountKobo === current.amountKobo && PREFERRED_ON_TIE[item.severity] < PREFERRED_ON_TIE[current.severity]);
    if (better) best.set(item.primaryId, item);
  }
  const kept = new Set(best.values());
  return findings.filter((item) => !countsTowardOwed(item) || kept.has(item));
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
  const findings = distinctFindings(rules.flatMap((rule) => rule.check(context))).sort(
    (a, b) => a.date.localeCompare(b.date) || SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );
  const dates = transactions.map((row) => row.date).sort();
  const reversed = transactions.filter(isFee).filter((fee) => fee.reversedBy !== null);
  const usedRefunds = new Set(reversed.map((fee) => fee.reversedBy));
  const unmatchedRefunds = transactions.filter((row) => isFeeRefund(row) && !usedRefunds.has(row.id));

  return {
    period: { from: dates[0] ?? '', to: dates[dates.length - 1] ?? '' },
    transactionCount: transactions.length,
    feeCount: context.fees.length,
    totalFeesKobo: sumKobo(context.fees.map((fee) => fee.debit)),
    owedKobo: sumKobo(findings.filter(countsTowardOwed).map((item) => item.amountKobo)),
    reviewKobo: sumKobo(findings.filter((item) => item.severity === 'review').map((item) => item.amountKobo)),
    byFeeKind: totalsByFeeKind(context.fees),
    reversedFeeCount: reversed.filter((fee) => fee.feeKind !== 'vat').length,
    reversedKobo: sumKobo(reversed.map((fee) => fee.debit)),
    unmatchedRefundKobo: sumKobo(unmatchedRefunds.map((row) => row.credit)),
    findings,
  };
}

export function prepareTransactions(transactions: readonly Transaction[]): ClassifiedTransaction[] {
  return matchReversals(linkFees(classifyAll(transactions)));
}

export function runAudit(transactions: readonly Transaction[], accountType: AccountType): AuditReport {
  return auditClassified(prepareTransactions(transactions), accountType);
}
