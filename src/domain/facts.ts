import { naira, type Kobo } from './money.ts';

const SECONDS_PER_DAY = 86_400;

export const BANK_FEES_2026 = {
  totalKobo: naira(521_790_000_000),
  totalLabel: '₦521.79 billion',
  days: 273,
  period: 'the first nine months of 2026',
  source: {
    document: 'TechEconomy: Senate gives CBN 60 days to audit over ₦521bn bank charges',
    url: 'https://techeconomy.ng/senate-gives-cbn-60-days-to-audit-over-521bn-bank-charges',
  },
} as const;

export function bankFeesPerSecond(): Kobo {
  return BANK_FEES_2026.totalKobo / (BANK_FEES_2026.days * SECONDS_PER_DAY);
}

export function bankFeesAfter(seconds: number): Kobo {
  return Math.floor(Math.max(0, seconds) * bankFeesPerSecond());
}
