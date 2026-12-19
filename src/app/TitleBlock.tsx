import { useRef } from 'react';
import { todayIso, type IsoDate } from '../domain/dates.ts';
import { formatNaira } from '../domain/money.ts';
import type { StatementFormat } from '../parsing/rawTable.ts';
import { Logo } from '../ui/Logo.tsx';
import { useSheet, vars } from '../ui/useSheet.ts';
import type { AuditState, StatementState, Step } from './useAuditFlow.ts';

const FORMAT_LABEL: Record<StatementFormat, string> = { pdf: 'PDF', xlsx: 'Excel', csv: 'CSV', markup: 'Excel' };

const SHEET: Record<Exclude<Step, 'upload'>, string> = {
  mapping: 'Columns · 2 / 4',
  audit: 'Results · 3 / 4',
  claim: 'Claim · 4 / 4',
};

interface Cell {
  label: string;
  value: string;
  tone?: 'stamp';
  wide?: boolean;
}

function shortDate(date: IsoDate): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function count(value: number): string {
  return value.toLocaleString('en-NG');
}

function cellsFor(step: Exclude<Step, 'upload'>, statement: StatementState | null, audit: AuditState | null): Cell[] {
  const sheet = { label: 'Sheet', value: SHEET[step] };
  const file = { label: 'File', value: statement?.fileName ?? 'Statement' };
  const today = { label: 'Date', value: shortDate(todayIso()) };

  if (step === 'mapping' || !audit) {
    return [
      sheet,
      file,
      { label: 'Format', value: statement ? FORMAT_LABEL[statement.table.format] : 'Unknown' },
      { label: 'Rows read', value: statement ? count(statement.table.rows.length) : '0' },
      { label: 'Read on', value: 'This device' },
      today,
    ];
  }

  const { report } = audit;
  const period = { label: 'Period', value: `${shortDate(report.period.from)} – ${shortDate(report.period.to)}`, wide: true };
  const owed = { label: 'May be owed', value: formatNaira(report.owedKobo), tone: 'stamp' as const, wide: true };

  if (step === 'audit') {
    return [
      sheet,
      file,
      period,
      { label: 'Charges checked', value: `${count(audit.charges)} in ${count(report.transactionCount)} lines` },
      { label: 'Break a rule', value: count(audit.flagged) },
      owed,
    ];
  }

  return [
    sheet,
    file,
    period,
    owed,
    { label: 'Bank must reply in', value: '30 days' },
    { label: 'Prepared', value: shortDate(todayIso()) },
  ];
}

interface TitleBlockProps {
  step: Exclude<Step, 'upload'>;
  statement: StatementState | null;
  audit: AuditState | null;
}

export function TitleBlock({ step, statement, audit }: TitleBlockProps) {
  const root = useRef<HTMLElement>(null);
  const sheetClass = useSheet(root, 0.4);
  const cells = cellsFor(step, statement, audit);

  return (
    <section ref={root} aria-label="Sheet details" className={`mt-20 ${sheetClass}`}>
      <div className="grid border border-line bg-paper sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="fade flex items-center justify-between gap-6 border-b border-line px-4 py-3 sm:flex-col sm:items-start sm:justify-center sm:border-b-0 sm:border-r">
          <Logo />
          <span className="label-mono text-[0.6rem] text-ink-soft">Checked on your device</span>
        </div>
        <dl className="grid grid-cols-2 gap-px bg-rule sm:grid-cols-3">
          {cells.map((cell, index) => (
            <div
              key={cell.label}
              className={`arrive min-w-0 bg-paper px-3.5 py-2.5 ${cell.wide ? 'col-span-2 sm:col-span-1' : ''}`}
              style={vars({ '--i': index, '--step': '55ms', '--at': '120ms' })}
            >
              <dt className="label-mono text-[0.58rem] text-ink-soft">{cell.label}</dt>
              <dd
                className={`mono mt-1 truncate text-[0.8rem] ${cell.tone === 'stamp' ? 'font-medium text-stamp' : 'text-ink'}`}
                title={cell.value}
              >
                {cell.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
