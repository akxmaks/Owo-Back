import type { AuditReport } from '../domain/audit/finding.ts';
import { bankFeesAfter, bankFeesPerSecond } from '../domain/facts.ts';
import { formatNaira } from '../domain/money.ts';
import { useElapsedSeconds } from '../ui/useElapsed.ts';

interface VisitReceiptProps {
  report: AuditReport | null;
}

const BARS = 40;

function duration(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  return minutes > 0 ? `${minutes} min ${whole % 60} s` : `${whole} s`;
}

function Line({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline gap-2 ${strong ? 'pt-3 text-[0.95rem] font-bold text-ink' : ''}`}>
      <dt className="shrink-0">{label}</dt>
      <span aria-hidden className="mb-1 min-w-4 flex-1 border-b border-dotted border-context" />
      <dd className="tabular shrink-0 text-right text-ink">{value}</dd>
    </div>
  );
}

function barColors(seconds: number, report: AuditReport | null): string[] {
  if (report && report.feeCount > 0) {
    const flagged = report.findings.length;
    const red = Math.max(1, Math.round((BARS * Math.min(flagged, report.feeCount)) / report.feeCount));
    return Array.from({ length: BARS }, (_, index) => (Math.floor(((index + 1) * red) / BARS) > Math.floor((index * red) / BARS) ? 'bg-stamp' : 'bg-flag'));
  }
  const filled = Math.min(BARS, Math.floor(seconds));
  return Array.from({ length: BARS }, (_, index) => (index < filled ? (index % 3 === 1 ? 'bg-field-bright' : index % 3 === 2 ? 'bg-mint' : 'bg-flag') : 'bg-rule'));
}

export function VisitReceipt({ report }: VisitReceiptProps) {
  const seconds = useElapsedSeconds(1000);
  const colors = barColors(seconds, report);

  return (
    <section aria-labelledby="receipt-title" className="w-full max-w-[26rem] rounded-xl border border-rule bg-paper px-5 py-5 paper-shadow">
      <h2 id="receipt-title" className="text-sm font-semibold text-ink">
        Receipt for your visit
      </h2>
      <div aria-hidden className="mt-3 flex h-6 gap-[2px]">
        {colors.map((color, index) => (
          <span key={index} className={`flex-1 rounded-[2px] transition-colors duration-500 ${color}`} />
        ))}
      </div>
      <dl className="mt-4 space-y-1.5 text-sm text-ink-soft">
        <Line label="Time on this page" value={duration(seconds)} />
        <Line label="Fees banks earned meanwhile" value={formatNaira(bankFeesAfter(seconds), { whole: true })} />
        <Line label="Their pace" value={`${formatNaira(bankFeesPerSecond(), { whole: true })} a second`} />
        <Line label="Charges you checked" value={report ? report.feeCount.toLocaleString('en-NG') : 'None yet'} />
        <Line label="Charges that break a rule" value={report ? report.findings.length.toLocaleString('en-NG') : '–'} />
        <div className="border-t border-rule" />
        <Line label="May be owed to you" value={report ? formatNaira(report.owedKobo) : 'Check a statement'} strong />
      </dl>
    </section>
  );
}
