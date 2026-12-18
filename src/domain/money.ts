export type Kobo = number;

export const KOBO_PER_NAIRA = 100;

export function naira(amount: number): Kobo {
  return Math.round(amount * KOBO_PER_NAIRA);
}

export function sumKobo(values: readonly Kobo[]): Kobo {
  return values.reduce((total, value) => total + value, 0);
}

export function perMille(base: Kobo, rate: number): Kobo {
  return Math.floor((base * rate) / 1000);
}

export function shareOf(total: Kobo, part: Kobo, whole: Kobo): Kobo {
  if (whole <= 0) return 0;
  return Math.round((total * Math.min(part, whole)) / whole);
}

const nairaFormatter = new Intl.NumberFormat('en-NG', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const wholeNairaFormatter = new Intl.NumberFormat('en-NG', {
  maximumFractionDigits: 0,
});

export function formatNaira(amount: Kobo, options: { whole?: boolean } = {}): string {
  const formatter = options.whole ? wholeNairaFormatter : nairaFormatter;
  const sign = amount < 0 ? '-' : '';
  return `${sign}₦${formatter.format(Math.abs(amount) / KOBO_PER_NAIRA)}`;
}
