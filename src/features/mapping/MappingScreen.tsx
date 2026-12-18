import { useMemo, useState } from 'react';
import type { StatementState } from '../../app/useAuditFlow.ts';
import { formatLongDate } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import type { AccountType } from '../../domain/transaction.ts';
import type { ColumnMapping } from '../../parsing/columns/guessColumns.ts';
import { normalize } from '../../parsing/normalize.ts';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';

type Field = 'date' | 'narration' | 'debit' | 'credit' | 'amount' | 'direction' | 'balance';
type AmountMode = 'split' | 'single';
type Picks = Record<Field, number | null>;

const FIELD_LABELS: Record<Field, { label: string; hint: string; optional?: boolean }> = {
  date: { label: 'Date', hint: 'When the money moved' },
  narration: { label: 'Description', hint: 'Narration or details' },
  debit: { label: 'Money out', hint: 'Debits and withdrawals' },
  credit: { label: 'Money in', hint: 'Credits and deposits' },
  amount: { label: 'Amount', hint: 'One column, minus for money out' },
  direction: { label: 'In or out', hint: 'Optional: a DR/CR column', optional: true },
  balance: { label: 'Balance', hint: 'Optional', optional: true },
};

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'savings', label: 'Savings' },
  { value: 'current', label: 'Current' },
  { value: 'unknown', label: 'Not sure' },
];

function picksFrom(mapping: ColumnMapping | null): Picks {
  return {
    date: mapping?.date ?? null,
    narration: mapping?.narration ?? null,
    debit: mapping?.debit ?? null,
    credit: mapping?.credit ?? null,
    amount: mapping?.amount ?? null,
    direction: mapping?.direction ?? null,
    balance: mapping?.balance ?? null,
  };
}

function mappingFrom(picks: Picks, mode: AmountMode, base: ColumnMapping | null): ColumnMapping | null {
  const { date, narration } = picks;
  const debit = mode === 'split' ? picks.debit : null;
  const credit = mode === 'split' ? picks.credit : null;
  const amount = mode === 'single' ? picks.amount : null;
  const direction = mode === 'single' ? picks.direction : null;
  if (date === null || narration === null) return null;
  if (mode === 'split' ? debit === null && credit === null : amount === null) return null;
  return { date, narration, debit, credit, amount, direction, balance: picks.balance, dateOrder: base?.dateOrder ?? 'dmy' };
}

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

interface MappingScreenProps {
  statement: StatementState;
  error: string | null;
  onConfirm: (mapping: ColumnMapping, accountType: AccountType) => void;
  onBack: () => void;
}

export function MappingScreen({ statement, error, onConfirm, onBack }: MappingScreenProps) {
  const { table, guess } = statement;
  const body = useMemo(() => table.rows.slice(guess.headerRow + 1), [table, guess]);
  const width = Math.max(guess.headers.length, ...body.slice(0, 20).map((row) => row.length));

  const columns = useMemo(
    () =>
      Array.from({ length: width }, (_, index) => {
        const sample = body.map((row) => row[index] ?? '').find((cell) => cell.trim() !== '') ?? '';
        const name = guess.headers[index]?.trim() || `Column ${index + 1}`;
        return { index, name, sample: sample.length > 22 ? `${sample.slice(0, 21)}…` : sample };
      }),
    [width, body, guess],
  );

  const [picks, setPicks] = useState<Picks>(() => picksFrom(guess.mapping));
  const [mode, setMode] = useState<AmountMode>(guess.mapping?.amount !== null && guess.mapping?.amount !== undefined ? 'single' : 'split');
  const [accountType, setAccountType] = useState<AccountType>(statement.accountType);
  const mapping = useMemo(() => mappingFrom(picks, mode, guess.mapping), [picks, mode, guess]);
  const preview = useMemo(() => (mapping ? normalize(table, guess.headerRow, mapping).transactions : []), [mapping, table, guess]);
  const fields: Field[] = ['date', 'narration', ...(mode === 'split' ? (['debit', 'credit'] as const) : (['amount', 'direction'] as const)), 'balance'];
  const ready = mapping !== null && preview.length > 0;

  return (
    <div>
      <h1 className="text-[clamp(2rem,7vw,3rem)] font-extrabold leading-none tracking-[-0.03em] text-ink">Check the columns</h1>
      <p className="mt-4 max-w-[56ch] break-words leading-relaxed text-ink-soft">
        We read <span className="font-semibold text-ink">{statement.fileName}</span>. If a column below is wrong, pick the right one.
      </p>

      <Paper className="mt-8">
        <div className="flex flex-wrap gap-2 border-b border-rule px-5 py-4 sm:px-6">
          {(
            [
              ['split', 'Money out and money in'],
              ['single', 'One amount column'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                mode === value ? 'bg-flag text-paper' : 'text-ink-soft ring-1 ring-rule hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <ul>
          {fields.map((field) => {
            const { label, hint, optional } = FIELD_LABELS[field];
            const picked = picks[field];
            return (
              <li key={field} className="grid gap-2 border-b border-rule px-5 py-4 last:border-0 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-6 sm:px-6">
                <label htmlFor={`column-${field}`} className="block">
                  <span className="block font-semibold">{label}</span>
                  <span className="block text-sm text-ink-soft">{hint}</span>
                </label>
                <select
                  id={`column-${field}`}
                  value={picked ?? ''}
                  onChange={(event) => setPicks((current) => ({ ...current, [field]: event.target.value === '' ? null : Number(event.target.value) }))}
                  className={`select-chevron w-full min-w-0 appearance-none rounded-lg border bg-paper py-3 pl-3 pr-10 text-base ${
                    picked === null ? (optional ? 'border-rule text-ink-soft' : 'border-stamp text-stamp') : 'border-flag/45 text-ink'
                  }`}
                >
                  <option value="">{optional ? 'Not in my statement' : 'Choose a column'}</option>
                  {columns.map((column) => (
                    <option key={column.index} value={column.index}>
                      {column.sample ? `${column.name}: ${column.sample}` : column.name}
                    </option>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>
      </Paper>

      <Paper className="mt-6 overflow-hidden" aria-live="polite">
        <div className="border-b border-rule bg-paper-shade px-5 py-4 sm:px-6">
          {ready ? (
            <>
              <p className="font-semibold">
                {preview.length.toLocaleString('en-NG')} transactions found
              </p>
              <p className="text-sm text-ink-soft">
                {formatLongDate(preview[0]!.date)} to {formatLongDate(preview[preview.length - 1]!.date)}
              </p>
            </>
          ) : (
            <p className="font-semibold text-stamp">
              {mapping ? 'No transactions found with these columns.' : 'Pick a date, a description and the money columns.'}
            </p>
          )}
        </div>
        {ready && (
          <ol className="tabular">
            {preview.slice(0, 4).map((row) => (
              <li key={row.id} className="flex items-center gap-3 border-b border-rule px-5 py-3 text-sm last:border-0 sm:px-6">
                <span className="w-12 shrink-0 text-ink-soft">{shortDate(row.date)}</span>
                <span className="min-w-0 flex-1 truncate">{row.narration}</span>
                <span className={`shrink-0 font-semibold ${row.credit > 0 ? 'text-flag' : 'text-ink'}`}>
                  {row.credit > 0 ? `+${formatNaira(row.credit)}` : `−${formatNaira(row.debit)}`}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Paper>

      <fieldset className="mt-8">
        <legend className="font-semibold text-ink">Account type</legend>
        <p className="mt-1 text-sm text-ink-soft">Some CBN rules are different for savings and current accounts.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ACCOUNT_TYPES.map(({ value, label }) => (
            <label
              key={value}
              className={`cursor-pointer rounded-full px-5 py-2.5 font-medium ring-1 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-flag ${
                accountType === value ? 'bg-flag text-paper ring-flag' : 'bg-paper text-ink ring-rule hover:ring-ink-soft'
              }`}
            >
              <input type="radio" name="accountType" value={value} checked={accountType === value} onChange={() => setAccountType(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-stamp-wash px-4 py-3 text-sm font-medium text-stamp">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Button disabled={!ready} onClick={() => mapping && onConfirm(mapping, accountType)}>
          Check my charges
        </Button>
        <Button tone="outline" onClick={onBack}>
          Choose another file
        </Button>
      </div>
    </div>
  );
}
