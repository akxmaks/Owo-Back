import { KOBO_PER_NAIRA, type Kobo } from '../../domain/money.ts';
import type { Recap, RecapGroup } from '../../domain/recap/buildRecap.ts';

export type SlideTone = 'field' | 'ink' | 'paper';

export type SlideValue =
  | { kind: 'money'; kobo: Kobo }
  | { kind: 'count'; count: number; unit: string }
  | { kind: 'text'; text: string };

export interface Slide {
  id: string;
  tone: SlideTone;
  kicker: string;
  value: SlideValue;
  caption: string;
  final?: boolean;
}

const AIRTIME_TOP_UP: Kobo = 100 * KOBO_PER_NAIRA;

const GROUP_LABEL: Record<RecapGroup, string> = {
  transfer: 'Transfer fees',
  levy: 'Stamp duty and levies',
  sms: 'SMS alerts',
  email: 'Email alerts',
  card: 'Card maintenance',
  account: 'Account maintenance',
  atm: 'ATM fees',
  other: 'Other charges',
};

function monthName(month: string, withYear = false): string {
  return new Date(`${month.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
}

function wholeNaira(kobo: Kobo): string {
  return `₦${Math.round(kobo / KOBO_PER_NAIRA).toLocaleString('en-NG')}`;
}

export function recapTitle(recap: Recap): string {
  const sameYear = recap.from.slice(0, 4) === recap.to.slice(0, 4);
  return sameYear
    ? `Your ${recap.from.slice(0, 4)} in bank charges`
    : `Your ${monthName(recap.from, true)} to ${monthName(recap.to, true)} in bank charges`;
}

export function recapPeriod(recap: Recap): string {
  const sameYear = recap.from.slice(0, 4) === recap.to.slice(0, 4);
  return sameYear
    ? `${monthName(recap.from)} to ${monthName(recap.to, true)}`
    : `${monthName(recap.from, true)} to ${monthName(recap.to, true)}`;
}

function pace(recap: Recap): string {
  const perDay = recap.days > 0 ? recap.chargeCount / recap.days : 0;
  if (perDay >= 1.5) return `That's about ${Math.round(perDay)} charges a day.`;
  if (perDay >= 0.75) return "That's about one charge a day.";
  if (perDay > 0) return `That's one charge every ${Math.round(1 / perDay)} days.`;
  return 'No charges in this statement.';
}

export function recapSlides(recap: Recap): Slide[] {
  const slides: Slide[] = [
    {
      id: 'title',
      tone: 'field',
      kicker: recapPeriod(recap),
      value: { kind: 'text', text: recapTitle(recap) },
      caption: `${recap.transactionCount.toLocaleString('en-NG')} transactions checked. Tap to see what your bank took.`,
    },
    {
      id: 'count',
      tone: 'field',
      kicker: 'Your bank charged you',
      value: { kind: 'count', count: recap.chargeCount, unit: recap.chargeCount === 1 ? 'time' : 'times' },
      caption: pace(recap),
    },
    {
      id: 'total',
      tone: 'ink',
      kicker: 'All together you paid',
      value: { kind: 'money', kobo: recap.totalFeesKobo },
      caption: 'in fees, levies and VAT.',
    },
  ];

  if (recap.topMonth) {
    slides.push({
      id: 'month',
      tone: 'field',
      kicker: 'Your most expensive month',
      value: { kind: 'text', text: monthName(recap.topMonth.month) },
      caption: `${wholeNaira(recap.topMonth.kobo)} in charges.`,
    });
  }

  if (recap.topGroup) {
    slides.push({
      id: 'group',
      tone: 'field',
      kicker: 'The biggest drain',
      value: { kind: 'text', text: GROUP_LABEL[recap.topGroup.group] },
      caption: `${wholeNaira(recap.topGroup.kobo)} across ${recap.topGroup.count} ${recap.topGroup.count === 1 ? 'charge' : 'charges'}.`,
    });
  }

  if (recap.smsKobo >= AIRTIME_TOP_UP) {
    const topUps = Math.floor(recap.smsKobo / AIRTIME_TOP_UP);
    slides.push({
      id: 'sms',
      tone: 'ink',
      kicker: 'SMS alerts alone cost you',
      value: { kind: 'money', kobo: recap.smsKobo },
      caption: `That's ${topUps} airtime top-ups of ₦100.`,
    });
  }

  if (recap.owedKobo > 0 && recap.totalFeesKobo > 0) {
    slides.push({
      id: 'share',
      tone: 'field',
      kicker: 'Of every ₦100 you paid in charges',
      value: { kind: 'money', kobo: Math.max(1, Math.round((recap.owedKobo / recap.totalFeesKobo) * 100)) * KOBO_PER_NAIRA },
      caption: 'may not have been allowed on the day it was taken.',
    });
  }

  slides.push(
    recap.owedKobo > 0
      ? {
          id: 'owed',
          tone: 'paper',
          kicker: 'Your bank may owe you',
          value: { kind: 'money', kobo: recap.owedKobo },
          caption:
            recap.flaggedCount === 1
              ? '1 charge breaks a rule that applied on its date.'
              : `${recap.flaggedCount.toLocaleString('en-NG')} charges break a rule that applied on their date.`,
          final: true,
        }
      : {
          id: 'owed',
          tone: 'paper',
          kicker: 'Good news',
          value: { kind: 'text', text: 'Nothing owed' },
          caption: 'Every charge we could match was within the rules we check.',
          final: true,
        },
  );

  return slides;
}
