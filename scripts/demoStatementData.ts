import { naira, type Kobo } from '../src/domain/money.ts';

export interface DemoRow {
  date: string;
  narration: string;
  debit: Kobo;
  credit: Kobo;
  balance: Kobo;
}

export const DEMO_ACCOUNT = {
  bank: 'Demo Bank',
  holder: 'Chika Provisions Store',
  accountNumber: '1234567890',
  accountType: 'Current' as const,
  from: '2026-01-01',
  to: '2026-11-30',
  openingBalance: naira(850_000),
};

const CUSTOMERS = ['ADAEZE OKAFOR', 'TUNDE BAKARE', 'IFEOMA NWOSU', 'MUSA ABDULLAHI', 'BLESSING ETIM', 'SEUN ADEYEMI', 'CHIOMA EZE', 'IBRAHIM SANI'];
const SUPPLIERS = ['DANGOTE DISTRIBUTOR', 'GOLDEN PENNY DEPOT', 'INDOMIE WHOLESALE', 'PEAK MILK AGENT', 'ONITSHA MAIN MKT'];
const PAYEES = ['EMEKA OBI', 'AISHA BELLO', 'KEHINDE ALAO', 'NNEKA UDE', 'YUSUF GARBA', 'TOSIN AJAYI'];
const BANKS = ['GTB', 'ACCESS', 'ZENITH', 'OPAY', 'KUDA', 'MONIEPOINT', 'UBA', 'FIRST BANK'];
const SHOPS = ['SHOPRITE LEKKI', 'BOLT RIDE', 'MTN AIRTIME', 'IKEDC TOKEN', 'MR BIGGS'];
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

interface Draft {
  date: string;
  order: number;
  narration: string;
  debit: Kobo;
  credit: Kobo;
}

function iso(month: number, day: number): string {
  return `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function daysIn(month: number): number {
  return new Date(Date.UTC(2026, month, 0)).getUTCDate();
}

function transferFee(amount: Kobo, month: number): Kobo {
  if (month < 5) return amount <= naira(5_000) ? naira(10) : amount <= naira(50_000) ? naira(25) : naira(50);
  if (amount <= naira(5_000)) return naira(10);
  if (amount <= naira(50_000)) return month <= 8 ? naira(25) : naira(10);
  return naira(50);
}

export function buildDemoStatement(): DemoRow[] {
  const random = seededRandom(20261218);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  const between = (min: number, max: number) => naira(Math.round((min + random() * (max - min)) / 50) * 50);
  let refCounter = 482_910_337_105;
  const nextRef = () => String((refCounter += 7_919));

  const drafts: Draft[] = [];
  let order = 0;
  const add = (draft: Omit<Draft, 'order'>) => drafts.push({ ...draft, order: order++ });
  const vat = (fee: Kobo) => Math.round(fee * 0.075);

  for (let month = 1; month <= 11; month += 1) {
    const monthDebits: Kobo[] = [];
    let monthTransactions = 0;
    const day = () => 1 + Math.floor(random() * (daysIn(month) - 1));

    const events: { day: number; run: (date: string) => void }[] = [];

    for (let index = 0; index < 22; index += 1) {
      const amount = random() < 0.3 ? between(2_000, 9_500) : between(10_000, 85_000);
      const wrongLevy = month >= 7 && month <= 9 && index % 9 === 4;
      events.push({
        day: day(),
        run: (date) => {
          const ref = nextRef();
          add({ date, narration: `NIP TRANSFER FROM ${pick(CUSTOMERS)} VIA ${pick(BANKS)} REF:${ref}`, debit: 0, credit: amount });
          monthTransactions += 1;
          if (wrongLevy) add({ date, narration: `STAMP DUTY REF:${ref}`, debit: naira(50), credit: 0 });
        },
      });
    }

    const outgoing = [
      ...Array.from({ length: 18 }, () => ({ amount: between(1_500, 5_000), payee: pick(PAYEES) })),
      ...Array.from({ length: 6 }, () => ({ amount: between(6_000, 9_900), payee: pick(PAYEES) })),
      ...Array.from({ length: 6 }, () => ({ amount: between(12_000, 48_000), payee: pick(PAYEES) })),
      ...Array.from({ length: 6 }, () => ({ amount: between(120_000, 420_000), payee: pick(SUPPLIERS) })),
    ];

    outgoing.forEach(({ amount, payee }, index) => {
      const duplicateFee = month === 10 && index === 3;
      events.push({
        day: day(),
        run: (date) => {
          const ref = nextRef();
          add({ date, narration: `MOBILE TRF TO ${pick(BANKS)}/${payee} REF:${ref}`, debit: amount, credit: 0 });
          monthDebits.push(amount);
          monthTransactions += 1;
          const fee = transferFee(amount, month);
          const feeCount = duplicateFee ? 2 : 1;
          for (let copy = 0; copy < feeCount; copy += 1) {
            add({ date, narration: `NIP CHARGE REF:${ref}`, debit: fee, credit: 0 });
            add({ date, narration: `VAT ON NIP CHARGE REF:${ref}`, debit: vat(fee), credit: 0 });
          }
          const stampDuty = amount >= naira(10_000) || (amount >= naira(8_000) && index % 2 === 0);
          if (stampDuty) add({ date, narration: `STAMP DUTY REF:${ref}`, debit: naira(50), credit: 0 });
        },
      });
    });

    for (let index = 0; index < 5; index += 1) {
      const amount = between(1_200, 18_000);
      events.push({
        day: day(),
        run: (date) => {
          add({ date, narration: `POS PURCHASE ${pick(SHOPS)} ${nextRef().slice(-6)}`, debit: amount, credit: 0 });
          monthDebits.push(amount);
          monthTransactions += 1;
        },
      });
    }

    events.sort((a, b) => a.day - b.day).forEach((event) => event.run(iso(month, event.day)));

    const lastDay = iso(month, daysIn(month));
    const debits = monthDebits.reduce((sum, value) => sum + value, 0);
    const maintenance = Math.floor(debits / 1000);
    add({ date: lastDay, narration: `ACCOUNT MAINTENANCE FEE ${MONTH_NAMES[month - 1]} 2026`, debit: maintenance, credit: 0 });
    add({ date: lastDay, narration: `VAT ON ACCOUNT MAINTENANCE FEE`, debit: vat(maintenance), credit: 0 });
    add({ date: lastDay, narration: `DEBIT CARD MAINTENANCE FEE ${MONTH_NAMES[month - 1]} 2026`, debit: naira(50), credit: 0 });
    add({ date: lastDay, narration: `VAT ON CARD MAINTENANCE FEE`, debit: vat(naira(50)), credit: 0 });
    add({ date: lastDay, narration: `SMS ALERT CHARGES FOR ${MONTH_NAMES[month - 1]} 2026`, debit: naira(4) * monthTransactions, credit: 0 });
    if (month === 6 || month === 7) add({ date: lastDay, narration: 'E-MAIL ALERT CHARGE', debit: naira(20), credit: 0 });
  }

  let balance = DEMO_ACCOUNT.openingBalance;
  return drafts
    .sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order)
    .map((draft) => {
      balance += draft.credit - draft.debit;
      return { date: draft.date, narration: draft.narration, debit: draft.debit, credit: draft.credit, balance };
    });
}
