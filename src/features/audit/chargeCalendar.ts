import { countsTowardOwed, type AuditReport } from '../../domain/audit/finding.ts';
import { addDays, type IsoDate } from '../../domain/dates.ts';
import type { Kobo } from '../../domain/money.ts';
import { isActiveFee, type ClassifiedTransaction } from '../../domain/transaction.ts';
import type { RowMark } from './summarize.ts';

export const MAX_WEEKS = 53;

export type DayTone = 'none' | 'charged' | 'review' | 'owed';

export interface CalendarDay {
  date: IsoDate;
  charges: number;
  flagged: number;
  review: number;
  owedKobo: Kobo;
  tone: DayTone;
  level: number;
}

export interface CalendarWeek {
  start: IsoDate;
  month: string | null;
  days: (CalendarDay | null)[];
}

export interface ChargeCalendar {
  weeks: CalendarWeek[];
  from: IsoDate;
  to: IsoDate;
  trimmed: boolean;
  chargedDays: number;
  owedDays: number;
  totalDays: number;
  worst: CalendarDay | null;
  streak: CalendarStreak | null;
}

export interface CalendarStreak {
  from: IsoDate;
  to: IsoDate;
  days: number;
  owedKobo: Kobo;
}

function longestStreak(days: readonly CalendarDay[]): CalendarStreak | null {
  let best: CalendarStreak | null = null;
  let runStart = 0;
  let runOwed = 0;
  days.forEach((day, index) => {
    if (day.owedKobo <= 0) {
      runStart = index + 1;
      runOwed = 0;
      return;
    }
    runOwed += day.owedKobo;
    const length = index - runStart + 1;
    if (!best || length > best.days || (length === best.days && runOwed > best.owedKobo)) {
      best = { from: days[runStart]!.date, to: day.date, days: length, owedKobo: runOwed };
    }
  });
  return best;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function weekday(date: IsoDate): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}

function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function levelFor(owed: Kobo, highest: Kobo): number {
  if (owed <= 0 || highest <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((owed / highest) * 4)));
}

export function buildChargeCalendar(
  report: AuditReport,
  transactions: readonly ClassifiedTransaction[],
  marks: ReadonlyMap<string, RowMark>,
): ChargeCalendar {
  const lastDay = report.period.to;
  const earliest = addDays(lastDay, -(MAX_WEEKS * 7 - 1 - weekday(lastDay)));
  const trimmed = report.period.from < earliest;
  const firstDay = trimmed ? earliest : report.period.from;

  const byDate = new Map<IsoDate, CalendarDay>();
  const dayFor = (date: IsoDate): CalendarDay => {
    let day = byDate.get(date);
    if (!day) {
      day = { date, charges: 0, flagged: 0, review: 0, owedKobo: 0, tone: 'none', level: 0 };
      byDate.set(date, day);
    }
    return day;
  };

  for (const row of transactions) {
    if (row.date < firstDay || row.date > lastDay) continue;
    if (!isActiveFee(row) || row.feeKind === 'vat') continue;
    const day = dayFor(row.date);
    day.charges += 1;
    const mark = marks.get(row.id);
    if (mark === 'review') day.review += 1;
    else if (mark) day.flagged += 1;
  }

  for (const finding of report.findings) {
    if (!countsTowardOwed(finding) || finding.date < firstDay || finding.date > lastDay) continue;
    dayFor(finding.date).owedKobo += finding.amountKobo;
  }

  const highest = Math.max(0, ...[...byDate.values()].map((day) => day.owedKobo));
  let worst: CalendarDay | null = null;
  for (const day of byDate.values()) {
    day.tone = day.owedKobo > 0 ? 'owed' : day.review > 0 ? 'review' : day.charges > 0 ? 'charged' : 'none';
    day.level = levelFor(day.owedKobo, highest);
    if (day.owedKobo > 0 && (!worst || day.owedKobo > worst.owedKobo)) worst = day;
  }

  const weeks: CalendarWeek[] = [];
  let start = addDays(firstDay, -weekday(firstDay));
  let lastMonth = '';
  while (start <= lastDay) {
    const days: (CalendarDay | null)[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = addDays(start, offset);
      if (date < firstDay || date > lastDay) {
        days.push(null);
        continue;
      }
      days.push(byDate.get(date) ?? { date, charges: 0, flagged: 0, review: 0, owedKobo: 0, tone: 'none', level: 0 });
    }
    const firstInRange = days.find((day): day is CalendarDay => day !== null);
    const monthIndex = firstInRange ? Number(firstInRange.date.slice(5, 7)) - 1 : -1;
    const month = monthIndex >= 0 ? `${MONTHS[monthIndex]}` : '';
    weeks.push({ start, month: month !== lastMonth ? month : null, days });
    lastMonth = month;
    start = addDays(start, 7);
  }

  const values = [...byDate.values()];
  return {
    weeks,
    from: firstDay,
    to: lastDay,
    trimmed,
    chargedDays: values.filter((day) => day.charges > 0).length,
    owedDays: values.filter((day) => day.owedKobo > 0).length,
    totalDays: daysBetween(firstDay, lastDay) + 1,
    worst,
    streak: longestStreak(weeks.flatMap((week) => week.days).filter((day) => day !== null)),
  };
}
