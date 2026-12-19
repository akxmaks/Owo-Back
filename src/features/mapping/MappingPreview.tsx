import { formatLongDate } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import type { Transaction } from '../../domain/transaction.ts';
import { Paper } from '../../ui/Paper.tsx';

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

interface MappingPreviewProps {
  hasMapping: boolean;
  preview: readonly Transaction[];
  rows?: number;
}

export function MappingPreview({ hasMapping, preview, rows = 4 }: MappingPreviewProps) {
  const ready = hasMapping && preview.length > 0;

  return (
    <Paper className="overflow-hidden" aria-live="polite">
      <div className="border-b border-rule bg-paper-shade px-5 py-4 sm:px-6">
        {ready ? (
          <>
            <p className="font-semibold">{preview.length.toLocaleString('en-NG')} transactions found</p>
            <p className="text-sm text-ink-soft">
              {formatLongDate(preview[0]!.date)} to {formatLongDate(preview[preview.length - 1]!.date)}
            </p>
          </>
        ) : (
          <p className="font-semibold text-stamp">
            {hasMapping ? 'No transactions found with these columns.' : 'Pick a date, a description and the money columns.'}
          </p>
        )}
      </div>
      {ready && (
        <ol className="mono">
          {preview.slice(0, rows).map((row) => (
            <li key={row.id} className="flex items-center gap-3 border-b border-rule px-5 py-3 text-[0.78rem] last:border-0 sm:px-6">
              <span className="w-[3.4rem] shrink-0 whitespace-nowrap text-ink-soft">{shortDate(row.date)}</span>
              <span className="min-w-0 flex-1 truncate">{row.narration}</span>
              <span className={`shrink-0 font-medium ${row.credit > 0 ? 'text-flag' : 'text-ink'}`}>
                {row.credit > 0 ? `+${formatNaira(row.credit)}` : `−${formatNaira(row.debit)}`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Paper>
  );
}
