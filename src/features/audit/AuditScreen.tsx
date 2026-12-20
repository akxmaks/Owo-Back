import { useEffect, useMemo, useState } from 'react';
import type { AuditState } from '../../app/useAuditFlow.ts';
import { formatNaira } from '../../domain/money.ts';
import { buildRecap } from '../../domain/recap/buildRecap.ts';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { StickyBar } from '../../ui/StickyBar.tsx';
import { RecapStory } from '../recap/RecapStory.tsx';
import { RecapTeaser } from '../recap/RecapTeaser.tsx';
import { AuditSummary } from './AuditSummary.tsx';
import { ChargesByMonth } from './ChargesByMonth.tsx';
import { ChargeCalendarView } from './ChargeCalendar.tsx';
import { FindingGroupView } from './FindingGroupView.tsx';
import { StatementScan } from './StatementScan.tsx';
import { chargeCount, flaggedChargeCount, groupFindings, markedRows, monthlyBars } from './summarize.ts';

const SCAN_MS = 4200;
const SCANNED = new WeakSet<object>();

interface AuditScreenProps {
  audit: AuditState;
  onClaim: () => void;
}

function useVisible(element: HTMLElement | null): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return visible;
}

export function AuditScreen({ audit, onClaim }: AuditScreenProps) {
  const { report, transactions, byId } = audit;
  const marks = useMemo(() => markedRows(report, byId), [report, byId]);
  const groups = useMemo(() => groupFindings(report.findings), [report]);
  const bars = useMemo(() => monthlyBars(report, transactions), [report, transactions]);
  const recap = useMemo(() => buildRecap(transactions, report), [transactions, report]);
  const [scanning, setScanning] = useState(() => !SCANNED.has(report));
  const [storyOpen, setStoryOpen] = useState(false);
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  const actionsVisible = useVisible(actions);
  const owesMoney = report.owedKobo > 0;
  const sideBySide = scanning || recap.chargeCount > 0;

  return (
    <div className="space-y-6">
      <div className={`grid grid-cols-1 gap-6 ${sideBySide ? 'lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]' : ''}`}>
        <AuditSummary
          ref={setActions}
          report={report}
          scanning={scanning}
          scanSeconds={SCAN_MS / 1000}
          flagged={flaggedChargeCount(marks)}
          charges={chargeCount(transactions)}
          onClaim={onClaim}
        />
        {scanning ? (
          <StatementScan
            transactions={transactions}
            marks={marks}
            durationMs={SCAN_MS}
            onDone={() => {
              SCANNED.add(report);
              setScanning(false);
            }}
          />
        ) : (
          recap.chargeCount > 0 && <RecapTeaser recap={recap} onPlay={() => setStoryOpen(true)} />
        )}
      </div>

      {!scanning && (
        <>
          <Paper className="px-5 py-6 sm:px-8">
            <h2 className="text-xl font-bold tracking-[-0.01em]">Charges by month</h2>
            <p className="mt-1 text-sm text-ink-soft">Hover or tap a month to see the amounts.</p>
            <div className="mt-5">
              <ChargesByMonth bars={bars} />
            </div>
          </Paper>

          <Paper className="px-5 py-6 sm:px-8">
            <ChargeCalendarView report={report} transactions={transactions} marks={marks} />
          </Paper>

          <Paper id="findings" className="scroll-mt-6 overflow-hidden">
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

      {!scanning && owesMoney && (
        <StickyBar show={!actionsVisible}>
          <p className="min-w-0 flex-1 text-sm leading-tight">
            <span className="block text-ink-soft">Your bank may owe you</span>
            <span className="mono block text-lg font-medium text-stamp">{formatNaira(report.owedKobo)}</span>
          </p>
          <Button onClick={onClaim}>Claim it back</Button>
        </StickyBar>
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
