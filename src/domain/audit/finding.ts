import type { IsoDate } from '../dates.ts';
import type { Kobo } from '../money.ts';
import type { FeeKind } from '../transaction.ts';
import type { SourceRef } from '../rules/sources.ts';

export type Severity = 'overcharge' | 'duplicate' | 'review';

export interface Finding {
  id: string;
  ruleId: string;
  severity: Severity;
  feeKind: FeeKind;
  date: IsoDate;
  title: string;
  explanation: string;
  primaryId: string;
  amountKobo: Kobo;
  evidence: string[];
  source: SourceRef;
}

export interface AuditReport {
  period: { from: IsoDate; to: IsoDate };
  transactionCount: number;
  feeCount: number;
  totalFeesKobo: Kobo;
  owedKobo: Kobo;
  reviewKobo: Kobo;
  byFeeKind: Record<FeeKind, Kobo>;
  reversedFeeCount: number;
  reversedKobo: Kobo;
  unmatchedRefundKobo: Kobo;
  findings: Finding[];
}

export function countsTowardOwed(finding: Finding): boolean {
  return finding.severity !== 'review';
}
