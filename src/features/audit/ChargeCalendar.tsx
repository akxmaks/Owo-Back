import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { AuditReport } from '../../domain/audit/finding.ts';
import { formatNaira } from '../../domain/money.ts';
import type { ClassifiedTransaction } from '../../domain/transaction.ts';
import { useSheet, vars } from '../../ui/useSheet.ts';
import { buildChargeCalendar, type CalendarDay } from './chargeCalendar.ts';
import type { RowMark } from './summarize.ts';

const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
const OWED_SHADES = ['', 'bg-stamp/35', 'bg-stamp/55', 'bg-stamp/75', 'bg-stamp'];

function cellColor(day: CalendarDay): string {
  if (day.tone === 'owed') return OWED_SHADES[day.level] ?? 'bg-stamp';
  if (day.tone === 'review') return 'bg-query/70';
  if (day.tone === 'charged') return 'bg-flag/25';
  return 'bg-grid';
}

function longDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function shortDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function describe(day: CalendarDay): string {
  const charges = day.charges === 0 ? 'no charges' : day.charges === 1 ? '1 charge' : `${day.charges} charges`;
  if (day.owedKobo > 0) return `${charges} · ${formatNaira(day.owedKobo)} may be owed`;
  if (day.review > 0) return `${charges} · ${day.review === 1 ? 'one needs' : `${day.review} need`} a closer look`;
  return day.charges > 0 ? `${charges} · all within the rules` : charges;
}

interface ChargeCalendarProps {
  report: AuditReport;
  transactions: readonly ClassifiedTransaction[];
  marks: ReadonlyMap<string, RowMark>;
}

export function ChargeCalendarView({ report, transactions, marks }: ChargeCalendarProps) {
  const calendar = useMemo(() => buildChargeCalendar(report, transactions, marks), [report, transactions, marks]);
  const [picked, setPicked] = useState<CalendarDay | null>(null);
  const [showRun, setShowRun] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const gridClass = useSheet(grid, 0.2);
  const shown = picked ?? calendar.worst;
  const days = useMemo(() => calendar.weeks.flatMap((week) => week.days).filter((day) => day !== null), [calendar]);
  const focusDate = shown?.date ?? days[0]?.date;

  const move = (event: KeyboardEvent, day: CalendarDay) => {
    const steps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
    const index = days.findIndex((entry) => entry.date === day.date);
    const target =
      event.key === 'Home'
        ? days[0]
        : event.key === 'End'
          ? days.at(-1)
          : steps[event.key] === undefined
            ? undefined
            : days[index + steps[event.key]!];
    if (!target && !(event.key in steps)) return;
    event.preventDefault();
    if (!target) return;
    setPicked(target);
    grid.current?.querySelector<HTMLElement>(`[data-day="${target.date}"]`)?.focus();
  };

  useEffect(() => {
    const scroller = grid.current;
    const worst = calendar.worst ? scroller?.querySelector<HTMLElement>(`[data-day="${calendar.worst.date}"]`) : null;
    if (!scroller || !worst || scroller.scrollWidth <= scroller.clientWidth) return;
    scroller.scrollLeft = worst.offsetLeft - scroller.clientWidth / 2;
  }, [calendar]);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-xl font-bold tracking-[-0.01em]">Charge calendar</h2>
        <p className="mono text-[0.78rem] text-ink-soft">
          Charged on {calendar.chargedDays} of {calendar.totalDays} days · over the rules on {calendar.owedDays}
        </p>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        Every day of the statement{calendar.trimmed ? ', last 12 months' : ''}. Red days are days your bank took more than the rules allow.
        Tap a day to see it.
      </p>

      {calendar.streak && calendar.streak.days > 1 && (
        <button
          type="button"
          aria-pressed={showRun}
          onClick={() => setShowRun((on) => !on)}
          onPointerEnter={(event) => event.pointerType === 'mouse' && setShowRun(true)}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setShowRun(false)}
          className={`mt-4 flex flex-wrap items-baseline gap-x-2 border-l-2 border-stamp py-0.5 pl-3 pr-2 text-left text-sm transition-colors ${showRun ? 'bg-stamp-wash' : 'hover:bg-stamp-wash'}`}
        >
          <span className="font-semibold text-stamp">{calendar.streak.days} days in a row</span>
          <span className="text-ink-soft">
            over the rules, {shortDate(calendar.streak.from)} to {shortDate(calendar.streak.to)} · {formatNaira(calendar.streak.owedKobo)}
          </span>
        </button>
      )}

      <div ref={grid} className={`relative -mx-5 mt-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0 ${gridClass}`}>
        <div className="inline-flex gap-[3px]" role="grid" aria-label="Charges per day">
          <div className="mr-1 flex flex-col gap-[3px] pt-[18px]" aria-hidden>
            {WEEKDAYS.map((label, index) => (
              <span key={index} className="mono flex h-[13px] items-center text-[0.6rem] leading-none text-ink-soft">
                {label}
              </span>
            ))}
          </div>
          {calendar.weeks.map((week, column) => (
            <div key={week.start} role="row" className="flex flex-col gap-[3px]">
              <span aria-hidden className="mono h-[15px] whitespace-nowrap text-[0.6rem] leading-none text-ink-soft">
                {week.month ?? ''}
              </span>
              {week.days.map((day, row) =>
                day === null ? (
                  <span key={row} aria-hidden className="size-[13px]" />
                ) : (
                  <button
                    key={day.date}
                    data-day={day.date}
                    type="button"
                    role="gridcell"
                    tabIndex={day.date === focusDate ? 0 : -1}
                    aria-label={`${longDate(day.date)}: ${describe(day)}`}
                    onPointerEnter={(event) => event.pointerType === 'mouse' && setPicked(day)}
                    onFocus={() => setPicked(day)}
                    onClick={() => setPicked(day)}
                    onKeyDown={(event) => move(event, day)}
                    className={`pop size-[13px] rounded-[2px] transition-shadow ${cellColor(day)} ${
                      shown?.date === day.date
                        ? 'shadow-[0_0_0_2px_var(--color-ink)]'
                        : showRun && calendar.streak && day.date >= calendar.streak.from && day.date <= calendar.streak.to
                          ? 'shadow-[0_0_0_2px_var(--color-stamp)]'
                          : ''
                    }`}
                    style={vars({ '--i': column, '--step': '12ms', '--d': '260ms' })}
                  />
                ),
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3 border-t border-rule pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="min-h-6 text-sm">
          {shown ? (
            <>
              <span className="mono text-ink">{longDate(shown.date)}</span>
              <span className="text-ink-soft"> · {!picked && shown.owedKobo > 0 ? 'your worst day · ' : ''}</span>
              <span className={shown.owedKobo > 0 ? 'font-medium text-stamp' : 'text-ink-soft'}>{describe(shown)}</span>
            </>
          ) : (
            <span className="text-ink-soft">No day broke a rule we check.</span>
          )}
        </p>
        <div aria-hidden className="mono flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.66rem] text-ink-soft">
          <span className="flex items-center gap-1.5">
            <span className="size-[11px] rounded-[2px] bg-grid" />
            No charge
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-[11px] rounded-[2px] bg-flag/25" />
            Charge
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-[11px] rounded-[2px] bg-query/70" />
            Check
          </span>
          <span className="flex items-center gap-1">
            {OWED_SHADES.slice(1).map((shade) => (
              <span key={shade} className={`size-[11px] rounded-[2px] ${shade}`} />
            ))}
            <span className="ml-0.5">Over the rules</span>
          </span>
        </div>
      </div>
    </div>
  );
}
