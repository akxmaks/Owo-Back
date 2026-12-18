import type { AuditReport, Finding } from '../audit/finding.ts';
import { KOBO_PER_NAIRA } from '../money.ts';
import { isFee, type ClassifiedTransaction } from '../transaction.ts';

const HEADER = ['finding', 'type', 'row', 'date', 'narration', 'debit_ngn', 'credit_ngn', 'refund_ngn', 'rule_document', 'rule_section'];

function cell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function ngn(kobo: number): string {
  return (kobo / KOBO_PER_NAIRA).toFixed(2);
}

function rowKind(row: ClassifiedTransaction): string {
  if (!isFee(row)) return 'transaction';
  return row.feeKind === 'vat' ? 'vat' : 'charge';
}

function refundRowId(item: Finding, byId: ReadonlyMap<string, ClassifiedTransaction>): string | undefined {
  if (item.evidence.includes(item.primaryId)) return item.primaryId;
  return item.evidence.find((id) => {
    const row = byId.get(id);
    return row !== undefined && isFee(row) && row.feeKind !== 'vat';
  });
}

export function evidenceCsv(report: AuditReport, byId: ReadonlyMap<string, ClassifiedTransaction>): string {
  const rows = report.findings.flatMap((item) => {
    const refundId = item.severity === 'review' ? undefined : refundRowId(item, byId);
    return item.evidence.flatMap((id) => {
      const row = byId.get(id);
      if (!row) return [];
      const refund = id === refundId ? ngn(item.amountKobo) : '';
      return [
        [item.title, item.severity, rowKind(row), row.date, row.narration, ngn(row.debit), ngn(row.credit), refund, item.source.document, item.source.section],
      ];
    });
  });
  return [HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}
