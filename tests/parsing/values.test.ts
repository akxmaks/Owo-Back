import { describe, expect, it } from 'vitest';
import { guessDateOrder, parseAmount, parseDate, parseDirection } from '../../src/parsing/values.ts';

describe('parseDate', () => {
  it('reads the date formats Nigerian banks use', () => {
    expect(parseDate('01-Jun-2026')).toBe('2026-06-01');
    expect(parseDate('1 Jun 2026 10:22')).toBe('2026-06-01');
    expect(parseDate('01-JUN-26')).toBe('2026-06-01');
    expect(parseDate('05/06/2026')).toBe('2026-06-05');
    expect(parseDate('05/06/2026', 'mdy')).toBe('2026-05-06');
    expect(parseDate('2026-06-05')).toBe('2026-06-05');
    expect(parseDate('Jun 5, 2026')).toBe('2026-06-05');
    expect(parseDate('Sept 5 2026')).toBe('2026-09-05');
  });

  it('rejects text and impossible dates', () => {
    expect(parseDate('Opening Balance')).toBeNull();
    expect(parseDate('31/02/2026')).toBeNull();
    expect(parseDate('')).toBeNull();
  });

  it('guesses day-first or month-first order from samples', () => {
    expect(guessDateOrder(['05/06/2026', '25/06/2026'])).toBe('dmy');
    expect(guessDateOrder(['06/05/2026', '06/25/2026'])).toBe('mdy');
    expect(guessDateOrder(['2026-06-05'])).toBe('ymd');
  });
});

describe('parseAmount', () => {
  it('reads amounts with symbols, commas and signs', () => {
    expect(parseAmount('1,234.56')).toEqual({ kobo: 123456, sign: 1 });
    expect(parseAmount('₦1,234.56')).toEqual({ kobo: 123456, sign: 1 });
    expect(parseAmount('NGN 50.00')).toEqual({ kobo: 5000, sign: 1 });
    expect(parseAmount('(1,000.00)')).toEqual({ kobo: 100000, sign: -1 });
    expect(parseAmount('-25.00')).toEqual({ kobo: 2500, sign: -1 });
    expect(parseAmount('25.00 DR')).toEqual({ kobo: 2500, sign: -1 });
    expect(parseAmount('25.00CR')).toEqual({ kobo: 2500, sign: 1 });
  });

  it('treats blanks and dashes as zero and rejects text', () => {
    expect(parseAmount('')).toEqual({ kobo: 0, sign: 0 });
    expect(parseAmount('-')).toEqual({ kobo: 0, sign: 0 });
    expect(parseAmount('Balance')).toBeNull();
  });
});

describe('more real-world values', () => {
  it('reads dates with a weekday or an ordinal day', () => {
    expect(parseDate('Tue, 02 Jun 2026 10:21:05')).toBe('2026-06-02');
    expect(parseDate('Tuesday 2 June 2026')).toBe('2026-06-02');
    expect(parseDate('2nd Jun 2026')).toBe('2026-06-02');
    expect(parseDate('June 2nd, 2026')).toBe('2026-06-02');
  });

  it('reads a typographic minus and a naira sign', () => {
    expect(parseAmount('−₦2,000.00')).toEqual({ kobo: 200_000, sign: -1 });
    expect(parseAmount('+₦5,000.00')).toEqual({ kobo: 500_000, sign: 1 });
  });

  it('reads debit and credit markers', () => {
    expect(['DR', 'D', 'Debit', 'cr', 'C', 'Credit', '', 'POS'].map(parseDirection)).toEqual([-1, -1, -1, 1, 1, 1, 0, 0]);
  });
});
