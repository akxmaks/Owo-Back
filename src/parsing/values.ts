import type { IsoDate } from '../domain/dates.ts';
import { naira, type Kobo } from '../domain/money.ts';

export type DateOrder = 'dmy' | 'mdy' | 'ymd';

const MONTHS: Readonly<Record<string, number>> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

const WEEKDAY_PREFIX = /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+/i;

function fullYear(year: number): number {
  return year < 100 ? 2000 + year : year;
}

function toIso(year: number, month: number, day: number): IsoDate | null {
  const date = new Date(Date.UTC(fullYear(year), month - 1, day));
  const valid = date.getUTCMonth() === month - 1 && date.getUTCDate() === day && fullYear(year) >= 2000;
  return valid ? date.toISOString().slice(0, 10) : null;
}

function monthNumber(name: string): number | null {
  return MONTHS[name.slice(0, 4).toLowerCase()] ?? MONTHS[name.slice(0, 3).toLowerCase()] ?? null;
}

export function parseDate(text: string, order: DateOrder = 'dmy'): IsoDate | null {
  const value = text.trim().replace(WEEKDAY_PREFIX, '');

  const ymd = value.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (ymd) return toIso(Number(ymd[1]), Number(ymd[2]), Number(ymd[3]));

  const numeric = value.match(/^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{2,4})\b/);
  if (numeric) {
    const [first, second, year] = [Number(numeric[1]), Number(numeric[2]), Number(numeric[3])];
    return order === 'mdy' ? toIso(year, first, second) : toIso(year, second, first);
  }

  const dayMonthName = value.match(/^(\d{1,2})(?:st|nd|rd|th)?[-/.\s]([A-Za-z]{3,9})[-/.,\s]+(\d{2,4})\b/);
  if (dayMonthName) {
    const month = monthNumber(dayMonthName[2]!);
    return month ? toIso(Number(dayMonthName[3]), month, Number(dayMonthName[1])) : null;
  }

  const monthNameDay = value.match(/^([A-Za-z]{3,9})[-\s](\d{1,2})(?:st|nd|rd|th)?,?[-\s](\d{2,4})\b/);
  if (monthNameDay) {
    const month = monthNumber(monthNameDay[1]!);
    return month ? toIso(Number(monthNameDay[3]), month, Number(monthNameDay[2])) : null;
  }

  return null;
}

export function guessDateOrder(samples: readonly string[]): DateOrder {
  const numeric = samples
    .map((sample) => sample.trim().replace(WEEKDAY_PREFIX, '').match(/^(\d{1,4})[-/.\s](\d{1,2})[-/.\s]/))
    .filter((match): match is RegExpMatchArray => match !== null);
  if (numeric.some((match) => match[1]!.length === 4)) return 'ymd';
  if (numeric.some((match) => Number(match[1]) > 12)) return 'dmy';
  if (numeric.some((match) => Number(match[2]) > 12)) return 'mdy';
  return 'dmy';
}

export interface ParsedAmount {
  kobo: Kobo;
  sign: 1 | -1 | 0;
}

export function parseAmount(text: string): ParsedAmount | null {
  const value = text.trim();
  if (value === '' || /^[-–—]+$/.test(value)) return { kobo: 0, sign: 0 };

  const marker = value.match(/(DR|CR)\.?$/i)?.[1]?.toUpperCase();
  const negative = /^\(.*\)$/.test(value) || /^[-–−]/.test(value) || /-$/.test(value) || marker === 'DR';
  const digits = value.replace(/(DR|CR)\.?$/i, '').replace(/[₦,\s()+\-–−]|NGN|N(?=\d)/gi, '');
  if (!/^\d+(\.\d+)?$/.test(digits)) return null;

  const kobo = naira(Number(digits));
  if (kobo === 0) return { kobo: 0, sign: 0 };
  return { kobo, sign: negative ? -1 : 1 };
}

const DEBIT_MARKER = /^(d|dr|debit|withdrawal|out|money\s*out)\.?$/i;
const CREDIT_MARKER = /^(c|cr|credit|deposit|in|money\s*in)\.?$/i;

export function parseDirection(text: string): 1 | -1 | 0 {
  const value = text.trim();
  if (DEBIT_MARKER.test(value)) return -1;
  if (CREDIT_MARKER.test(value)) return 1;
  return 0;
}

export function isDirectionLike(text: string): boolean {
  return parseDirection(text) !== 0;
}

export function isDateLike(text: string): boolean {
  return parseDate(text) !== null || parseDate(text, 'mdy') !== null;
}

export function isAmountLike(text: string): boolean {
  return /\d/.test(text) && /[.,]\d{2}\b/.test(text) && parseAmount(text) !== null;
}
