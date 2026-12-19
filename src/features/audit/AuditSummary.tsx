import { forwardRef } from 'react';
import type { AuditReport } from '../../domain/audit/finding.ts';
import { formatLongDate } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { OwedCounter } from './OwedCounter.tsx';

interface AuditSummaryProps {
  report: AuditReport;
  scanning: boolean;
  scanSeconds: number;
  flagged: number;
  charges: number;
  onClaim: () => void;
}

export const AuditSummary = forwardRef<HTMLDivElement, AuditSummaryProps>(function AuditSummary(
  { report, scanning, scanSeconds, flagged, charges, onClaim },
  actions,
) {
  const owesMoney = report.owedKobo > 0;

  return (
    <Paper className="relative overflow-hidden px-6 pb-7 pt-6 sm:px-8">
      <p className="text-ink-soft">{owesMoney ? 'Your bank may owe you' : 'Charges checked'}</p>
      <div className="mt-1 flex flex-wrap items-end gap-x-6 gap-y-3">
        {owesMoney ? (
          <OwedCounter
            amount={report.owedKobo}
            durationSeconds={scanSeconds}
            settled={!scanning}
            className="mono text-[clamp(2.6rem,10vw,4.6rem)] font-medium leading-none tracking-[-0.05em] text-stamp"
          />
        ) : (
          <span className="text-[clamp(2.4rem,9vw,4rem)] font-semibold leading-none tracking-[-0.03em] text-flag">Nothing owed</span>
        )}
        {!scanning && owesMoney && <Stamp label="Overcharged" size="lg" rotate={-9} haptic className="mb-2" />}
      </div>
      <div className="mt-5 space-y-1 text-[0.95rem] leading-relaxed">
        <p>
          {owesMoney
            ? charges === 1
              ? 'The only charge breaks a CBN or tax rule that applied on its date.'
              : `${flagged} of ${charges} charges break a CBN or tax rule that applied on their date.`
            : `All ${charges} charges we could match are within the CBN limits.`}
        </p>
        <p className="text-ink-soft">
          Statement from {formatLongDate(report.period.from)} to {formatLongDate(report.period.to)},{' '}
          {report.transactionCount.toLocaleString('en-NG')} transactions.
        </p>
        {report.reviewKobo > 0 && (
          <p className="text-ink-soft">
            Plus <span className="font-semibold text-query">{formatNaira(report.reviewKobo)}</span> in SMS charges worth asking about.
          </p>
        )}
        {report.reversedFeeCount > 0 && (
          <p className="text-ink-soft">
            {report.reversedFeeCount === 1 ? '1 charge' : `${report.reversedFeeCount} charges`} your bank already reversed (
            {formatNaira(report.reversedKobo)}) are not counted.
          </p>
        )}
        {report.unmatchedRefundKobo > 0 && (
          <p className="text-ink-soft">
            Your bank also refunded {formatNaira(report.unmatchedRefundKobo)} in charges. If that refund covers charges listed here, take it
            off your claim.
          </p>
        )}
      </div>
      {!scanning && (
        <div ref={actions} className="mt-6 flex flex-wrap gap-3">
          <Button onClick={onClaim}>{owesMoney ? 'Claim it back' : 'See the details'}</Button>
          <a
            href="#findings"
            className="inline-flex min-h-12 items-center rounded-[3px] bg-paper px-6 text-[0.95rem] font-semibold text-flag ring-1 ring-flag/35 hover:bg-flag-wash hover:ring-flag"
          >
            See what we found
          </a>
        </div>
      )}
    </Paper>
  );
});
