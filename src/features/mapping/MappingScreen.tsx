import { useMemo, useState } from 'react';
import type { StatementState } from '../../app/useAuditFlow.ts';
import type { AccountType } from '../../domain/transaction.ts';
import type { ColumnMapping } from '../../parsing/columns/guessColumns.ts';
import { normalize } from '../../parsing/normalize.ts';
import { Button } from '../../ui/Button.tsx';
import { Listbox, type ListboxOption } from '../../ui/Listbox.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { StickyBar } from '../../ui/StickyBar.tsx';
import { MappingPreview } from './MappingPreview.tsx';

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
        const samples = [...new Set(body.map((row) => (row[index] ?? '').trim()).filter((cell) => cell !== ''))].slice(0, 2);
        const name = guess.headers[index]?.trim() || `Column ${index + 1}`;
        return { index, name, detail: samples.map((sample) => (sample.length > 24 ? `${sample.slice(0, 23)}…` : sample)).join(', ') };
      }),
    [width, body, guess],
  );

  const optionsFor = (field: Field): ListboxOption[] => [
    { value: null, label: FIELD_LABELS[field].optional ? 'Not in my statement' : 'Choose a column' },
    ...columns.map((column) => ({
      value: column.index,
      label: column.name,
      detail: column.detail || 'Empty column',
      badge: guess.mapping?.[field] === column.index ? 'Suggested' : undefined,
    })),
  ];

  const [picks, setPicks] = useState<Picks>(() => picksFrom(guess.mapping));
  const [mode, setMode] = useState<AmountMode>(guess.mapping?.amount !== null && guess.mapping?.amount !== undefined ? 'single' : 'split');
  const [accountType, setAccountType] = useState<AccountType>(statement.accountType);
  const mapping = useMemo(() => mappingFrom(picks, mode, guess.mapping), [picks, mode, guess]);
  const preview = useMemo(() => (mapping ? normalize(table, guess.headerRow, mapping).transactions : []), [mapping, table, guess]);
  const fields: Field[] = [
    'date',
    'narration',
    ...(mode === 'split' ? (['debit', 'credit'] as const) : (['amount', 'direction'] as const)),
    'balance',
  ];
  const ready = mapping !== null && preview.length > 0;
  const confirm = () => mapping && onConfirm(mapping, accountType);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-10">
      <div className="min-w-0">
        <h1 className="text-[clamp(2rem,7vw,3rem)] font-semibold leading-none tracking-[-0.03em] text-ink">Check the columns</h1>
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
                className={`min-h-10 rounded-[3px] px-4 text-sm font-semibold transition-colors ${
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
                <li
                  key={field}
                  className="grid gap-2 border-b border-rule px-5 py-4 last:border-0 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-6 sm:px-6"
                >
                  <span className="block">
                    <span id={`column-${field}-label`} className="block font-semibold">
                      {label}
                    </span>
                    <span className="block text-sm text-ink-soft">{hint}</span>
                  </span>
                  <Listbox
                    title={label}
                    labelledBy={`column-${field}-label`}
                    value={picked}
                    options={optionsFor(field)}
                    tone={picked !== null ? 'picked' : optional ? 'optional' : 'missing'}
                    onChange={(value) => setPicks((current) => ({ ...current, [field]: value }))}
                  />
                </li>
              );
            })}
          </ul>
        </Paper>

        <fieldset className="mt-8">
          <legend className="font-semibold text-ink">Account type</legend>
          <p className="mt-1 text-sm text-ink-soft">Some CBN rules are different for savings and current accounts.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ACCOUNT_TYPES.map(({ value, label }) => (
              <label
                key={value}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-[3px] px-5 font-medium ring-1 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-flag ${
                  accountType === value ? 'bg-flag text-paper ring-flag' : 'bg-paper text-ink ring-rule hover:ring-ink-soft'
                }`}
              >
                <input
                  type="radio"
                  name="accountType"
                  value={value}
                  checked={accountType === value}
                  onChange={() => setAccountType(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="mt-6 border border-stamp/40 bg-stamp-wash px-4 py-3 text-sm font-medium text-stamp">
            {error}
          </p>
        )}
      </div>

      <aside className="min-w-0 lg:sticky lg:top-6">
        <MappingPreview hasMapping={mapping !== null} preview={preview} />
        <div className="mt-6 hidden flex-col gap-3 lg:flex">
          <Button disabled={!ready} onClick={confirm}>
            Check my charges
          </Button>
          <Button tone="outline" onClick={onBack}>
            Choose another file
          </Button>
        </div>
        <div className="mt-6 lg:hidden">
          <Button tone="outline" onClick={onBack}>
            Choose another file
          </Button>
        </div>
      </aside>

      <StickyBar>
        <p className="min-w-0 flex-1 text-sm leading-tight">
          <span className="block font-semibold">
            {ready ? `${preview.length.toLocaleString('en-NG')} transactions` : 'Columns missing'}
          </span>
          <span className="block text-ink-soft">{ready ? 'ready to check' : 'pick them above'}</span>
        </p>
        <Button disabled={!ready} onClick={confirm}>
          Check my charges
        </Button>
      </StickyBar>
    </div>
  );
}
