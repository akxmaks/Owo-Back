import type { AuditReport } from '../audit/finding.ts';
import { KOBO_PER_NAIRA } from '../money.ts';
import type { ClassifiedTransaction } from '../transaction.ts';

const HEADER = ['finding', 'type', 'date', 'narration', 'debit_ngn', 'credit_ngn', 'refund_ngn', 'rule_document', 'rule_section'];

function cell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function ngn(kobo: number): string {
  return (kobo / KOBO_PER_NAIRA).toFixed(2);
}

export function evidenceCsv(report: AuditReport, byId: ReadonlyMap<string, ClassifiedTransaction>): string {
  const rows = report.findings.flatMap((item) =>
    item.evidence.flatMap((id, index) => {
      const row = byId.get(id);
      if (!row) return [];
      const refund = index === 0 && item.severity !== 'review' ? ngn(item.amountKobo) : '';
      return [[item.title, item.severity, row.date, row.narration, ngn(row.debit), ngn(row.credit), refund, item.source.document, item.source.section]];
    }),
  );
  return [HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}
