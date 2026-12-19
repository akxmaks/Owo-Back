import { useEffect, useMemo, useState } from 'react';
import { formatNaira } from '../../domain/money.ts';
import type { ClassifiedTransaction } from '../../domain/transaction.ts';
import { Paper } from '../../ui/Paper.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import type { RowMark } from './summarize.ts';

const MAX_ROWS = 110;
const VISIBLE = 7;
const ROW_HEIGHT = 34;

const STAMP_LABEL: Record<RowMark, string> = {
  overcharge: 'Overcharged',
  duplicate: 'Duplicate',
  review: 'Query',
};

function scanSequence(transactions: readonly ClassifiedTransaction[], marks: ReadonlyMap<string, RowMark>) {
  const flagged = transactions.filter((row) => marks.has(row.id));
  const flaggedBudget = Math.min(flagged.length, Math.round(MAX_ROWS * 0.45));
  const flaggedStep = flagged.length / Math.max(flaggedBudget, 1);
  const keepFlagged = new Set(Array.from({ length: flaggedBudget }, (_, index) => flagged[Math.floor(index * flaggedStep)]!.id));
  const plainStep = Math.max(1, Math.ceil((transactions.length - flagged.length) / (MAX_ROWS - flaggedBudget)));
  let plainSeen = 0;
  return transactions.filter((row) => {
    if (marks.has(row.id)) return keepFlagged.has(row.id);
    plainSeen += 1;
    return plainSeen % plainStep === 0;
  });
}

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

interface StatementScanProps {
  transactions: readonly ClassifiedTransaction[];
  marks: ReadonlyMap<string, RowMark>;
  durationMs: number;
  onDone: () => void;
}

export function StatementScan({ transactions, marks, durationMs, onDone }: StatementScanProps) {
  const sequence = useMemo(() => scanSequence(transactions, marks), [transactions, marks]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (count >= sequence.length) {
      const timer = window.setTimeout(onDone, 700);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setCount((value) => value + 1), durationMs / Math.max(sequence.length, 1));
    return () => window.clearTimeout(timer);
  }, [count, sequence.length, durationMs, onDone]);

  const visible = sequence.slice(Math.max(0, count - VISIBLE), count);

  return (
    <Paper className="overflow-hidden" aria-label="Checking your statement">
      <div className="flex items-center justify-between gap-3 border-b border-rule bg-paper-shade px-4 py-2 text-sm text-ink-soft">
        <span className="min-w-0 truncate">Checking each charge</span>
        <span className="flex shrink-0 items-center gap-3">
          <span className="tabular whitespace-nowrap">
            {Math.min(count, sequence.length)} / {sequence.length}
          </span>
          <button
            type="button"
            onClick={() => setCount(sequence.length)}
            className="rounded-[3px] bg-paper px-3 py-1 text-xs font-semibold text-ink-soft ring-1 ring-rule hover:text-ink"
          >
            Skip
          </button>
        </span>
      </div>
      <ol className="flex flex-col justify-end overflow-hidden" style={{ height: VISIBLE * ROW_HEIGHT }}>
        {visible.map((row) => {
          const mark = marks.get(row.id);
          const flagged = mark && mark !== 'review';
          return (
            <li
              key={row.id}
              className={`flex shrink-0 items-center gap-3 border-b border-rule px-4 text-sm ${flagged ? 'bg-stamp-wash/60' : ''}`}
              style={{ height: ROW_HEIGHT }}
            >
              <span className="mono hidden w-14 shrink-0 text-[0.78rem] text-ink-soft sm:inline">{shortDate(row.date)}</span>
              <span className="min-w-0 flex-1 truncate">{row.narration}</span>
              {mark && (
                <Stamp label={STAMP_LABEL[mark]} tone={mark === 'review' ? 'query' : 'overcharge'} rotate={-4} className="shrink-0" />
              )}
              <span className="mono shrink-0 text-[0.82rem] font-medium">
                {row.debit > 0 ? `−${formatNaira(row.debit)}` : `+${formatNaira(row.credit)}`}
              </span>
            </li>
          );
        })}
      </ol>
    </Paper>
  );
}
