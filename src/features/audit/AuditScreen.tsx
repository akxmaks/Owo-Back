import { useMemo, useState } from 'react';
import type { AuditState } from '../../app/useAuditFlow.ts';
import { formatLongDate } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import { buildRecap } from '../../domain/recap/buildRecap.ts';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { RecapStory } from '../recap/RecapStory.tsx';
import { RecapTeaser } from '../recap/RecapTeaser.tsx';
import { ChargesByMonth } from './ChargesByMonth.tsx';
import { FindingGroupView } from './FindingGroupView.tsx';
import { OwedCounter } from './OwedCounter.tsx';
import { StatementScan } from './StatementScan.tsx';
import { chargeCount, flaggedChargeCount, groupFindings, markedRows, monthlyBars } from './summarize.ts';

const SCAN_MS = 4200;

interface AuditScreenProps {
  audit: AuditState;
  onClaim: () => void;
}

export function AuditScreen({ audit, onClaim }: AuditScreenProps) {
  const { report, transactions, byId } = audit;
  const marks = useMemo(() => markedRows(report, byId), [report, byId]);
  const groups = useMemo(() => groupFindings(report.findings), [report]);
  const bars = useMemo(() => monthlyBars(report, transactions), [report, transactions]);
  const recap = useMemo(() => buildRecap(transactions, report), [transactions, report]);
  const [scanning, setScanning] = useState(true);
  const [storyOpen, setStoryOpen] = useState(false);
  const flagged = flaggedChargeCount(marks);
  const charges = chargeCount(transactions);
  const owesMoney = report.owedKobo > 0;

  return (
    <div className="space-y-6">
      <Paper className="relative overflow-hidden px-6 pb-7 pt-6 sm:px-8">
        <p className="text-ink-soft">{owesMoney ? 'Your bank may owe you' : 'Charges checked'}</p>
        <div className="mt-1 flex flex-wrap items-end gap-x-6 gap-y-3">
          {owesMoney ? (
            <OwedCounter amount={report.owedKobo} durationSeconds={SCAN_MS / 1000} settled={!scanning} className="text-[clamp(2.8rem,11vw,5rem)] font-extrabold leading-none tracking-[-0.04em] text-stamp" />
          ) : (
            <span className="text-[clamp(2.4rem,9vw,4rem)] font-extrabold leading-none tracking-[-0.03em] text-flag">Nothing owed</span>
          )}
          {!scanning && owesMoney && <Stamp label="Overcharged" size="lg" rotate={-9} className="mb-2" />}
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
            Statement from {formatLongDate(report.period.from)} to {formatLongDate(report.period.to)}, {report.transactionCount.toLocaleString('en-NG')} transactions.
          </p>
          {report.reviewKobo > 0 && (
            <p className="text-ink-soft">
              Plus <span className="font-semibold text-query">{formatNaira(report.reviewKobo)}</span> in SMS charges worth asking about.
            </p>
          )}
          {report.reversedFeeCount > 0 && (
            <p className="text-ink-soft">
              {report.reversedFeeCount === 1 ? '1 charge' : `${report.reversedFeeCount} charges`} your bank already reversed
              ({formatNaira(report.reversedKobo)}) are not counted.
            </p>
          )}
          {report.unmatchedRefundKobo > 0 && (
            <p className="text-ink-soft">
              Your bank also refunded {formatNaira(report.unmatchedRefundKobo)} in charges. If that refund covers charges listed
              here, take it off your claim.
            </p>
          )}
        </div>
        {!scanning && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={onClaim}>{owesMoney ? 'Claim it back' : 'See the details'}</Button>
            <a href="#findings" className="inline-flex min-h-12 items-center rounded-full bg-paper px-6 text-[0.95rem] font-semibold text-flag ring-1 ring-flag/35 hover:bg-flag-wash hover:ring-flag">
              See what we found
            </a>
          </div>
        )}
      </Paper>

      {scanning ? (
        <StatementScan transactions={transactions} marks={marks} durationMs={SCAN_MS} onDone={() => setScanning(false)} />
      ) : (
        <>
          {recap.chargeCount > 0 && <RecapTeaser recap={recap} onPlay={() => setStoryOpen(true)} />}
          <Paper className="px-5 py-6 sm:px-8">
            <h2 className="text-xl font-bold tracking-[-0.01em]">Charges by month</h2>
            <p className="mt-1 text-sm text-ink-soft">Hover or tap a month to see the amounts.</p>
            <div className="mt-5">
              <ChargesByMonth bars={bars} />
            </div>
          </Paper>

          <Paper id="findings" className="overflow-hidden">
            <div className="border-b border-rule px-5 pb-4 pt-6 sm:px-6">
              <h2 className="text-xl font-bold tracking-[-0.01em]">What we found</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Open a line to see each charge, the rule it breaks and the link to the CBN document.
              </p>
            </div>
            {groups.length > 0 ? (
              <ul>
                {groups.map((group) => (
                  <FindingGroupView key={group.key} group={group} byId={byId} />
                ))}
              </ul>
            ) : (
              <p className="px-6 py-6">No charge broke a rule we check. Keep the statement: you can check again next month.</p>
            )}
            {audit.skippedRows > 0 && (
              <p className="border-t border-rule px-6 py-4 text-sm text-ink-soft">
                {audit.skippedRows} lines without a date or amount were skipped, such as opening balances and page totals.
              </p>
            )}
          </Paper>
        </>
      )}
      {storyOpen && (
        <RecapStory
          recap={recap}
          onClose={() => setStoryOpen(false)}
          onClaim={() => {
            setStoryOpen(false);
            onClaim();
          }}
        />
      )}
    </div>
  );
}
