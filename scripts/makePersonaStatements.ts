import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { naira, type Kobo } from '../src/domain/money.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Row {
  date: string;
  time: string;
  narration: string;
  amount: Kobo;
  reference: string;
}

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

function iso(month: number, day: number): string {
  return `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function daysIn(month: number): number {
  return new Date(Date.UTC(2026, month, 0)).getUTCDate();
}

function money(kobo: number): string {
  return (Math.abs(kobo) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function vat(fee: Kobo): Kobo {
  return Math.round(fee * 0.075);
}

function generator(seed: number) {
  const random = seededRandom(seed);
  let reference = 260_100_448_231;
  return {
    random,
    pick: <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]!,
    between: (min: number, max: number, step = 50) => naira(Math.round((min + random() * (max - min)) / step) * step),
    day: (month: number) => 1 + Math.floor(random() * (daysIn(month) - 1)),
    time: () => `${String(7 + Math.floor(random() * 14)).padStart(2, '0')}:${String(Math.floor(random() * 60)).padStart(2, '0')}:${String(Math.floor(random() * 60)).padStart(2, '0')}`,
    reference: () => String((reference += 6_197)),
  };
}

function sortRows(rows: Row[]): Row[] {
  return rows
    .map((row, order) => ({ row, order }))
    .sort((a, b) => a.row.date.localeCompare(b.row.date) || a.row.time.localeCompare(b.row.time) || a.order - b.order)
    .map(({ row }) => row);
}

function adaRows(): Row[] {
  const g = generator(20261219);
  const rows: Row[] = [];
  const FRIENDS = ['TEMI ADEBAYO', 'KAYODE OLA', 'ZAINAB IDRIS', 'CHINEDU EZE', 'FAVOUR AKPAN', 'DAMILOLA OYE'];
  const SPENDS = ['CAMPUS CAFETERIA', 'BOLT RIDES', 'SHOPRITE', 'CHICKEN REPUBLIC', 'PRINTING SHOP', 'BOOKSHOP UNILAG'];

  for (let month = 1; month <= 11; month += 1) {
    const allowanceDay = 1 + Math.floor(g.random() * 3);
    const allowance = g.between(40_000, 60_000, 5_000);
    const time = g.time();
    const allowanceRef = g.reference();
    rows.push({ date: iso(month, allowanceDay), time, narration: `Transfer from NGOZI OKEKE (MUM) | ${g.pick(['GTB', 'ACCESS', 'ZENITH'])}`, amount: allowance, reference: allowanceRef });
    rows.push({ date: iso(month, allowanceDay), time, narration: 'Stamp Duty', amount: -naira(50), reference: allowanceRef });

    for (let gig = 0; gig < 3; gig += 1) {
      const amount = g.between(3_000, 15_000, 500);
      const date = iso(month, g.day(month));
      const gigTime = g.time();
      const gigRef = g.reference();
      rows.push({ date, time: gigTime, narration: `Transfer from ${g.pick(FRIENDS)} | Hair braiding`, amount, reference: gigRef });
      if (amount >= naira(10_000)) rows.push({ date, time: gigTime, narration: 'Stamp Duty', amount: -naira(50), reference: gigRef });
    }

    for (let send = 0; send < 14; send += 1) {
      const amount = g.random() < 0.8 ? g.between(300, 4_500) : g.between(6_000, 18_000, 500);
      const date = iso(month, g.day(month));
      const sendTime = g.time();
      const sendRef = g.reference();
      rows.push({ date, time: sendTime, narration: `Transfer to ${g.pick(FRIENDS)} | ${g.pick(['Opay', 'Kuda', 'Moniepoint', 'UBA'])}`, amount: -amount, reference: sendRef });
      rows.push({ date, time: sendTime, narration: 'Transfer Fee', amount: -naira(10), reference: sendRef });
      if (amount >= naira(10_000)) rows.push({ date, time: sendTime, narration: 'Stamp Duty', amount: -naira(50), reference: sendRef });
    }

    for (let spend = 0; spend < 6; spend += 1) {
      rows.push({ date: iso(month, g.day(month)), time: g.time(), narration: `POS Payment | ${g.pick(SPENDS)}`, amount: -g.between(800, 6_500), reference: g.reference() });
    }
    rows.push({ date: iso(month, g.day(month)), time: g.time(), narration: `Airtime | MTN ${g.pick(['0803', '0806', '0813'])}***${Math.floor(g.random() * 900 + 100)}`, amount: -g.between(500, 2_000, 100), reference: g.reference() });

    if (month % 3 === 0) {
      const date = iso(month, daysIn(month));
      rows.push({ date, time: '23:58:10', narration: `Card Maintenance Fee Q${month / 3} 2026`, amount: -naira(50), reference: g.reference() });
      rows.push({ date, time: '23:58:11', narration: 'VAT on Card Maintenance Fee', amount: -vat(naira(50)), reference: g.reference() });
    }
  }
  return sortRows(rows);
}

function musaRows(): Row[] {
  const g = generator(20261220);
  const rows: Row[] = [];
  const BUYERS = ['ALHAJI SANI STORES', 'MAMA PUT KITCHEN', 'GRACE FOODS', 'BABA ONIRESI', 'EZINNE SUPERMART', 'HAUWA PROVISIONS'];
  const SUPPLIERS = ['KANO GRAINS DEPOT', 'MILE 12 TOMATO MKT', 'BUA RICE AGENT', 'OLAM FLOUR DIST'];
  const DRIVERS = ['MUSTAPHA DRIVER', 'IKECHUKWU LOGISTICS', 'GIG TRUCK HIRE'];

  for (let month = 1; month <= 11; month += 1) {
    let debits = 0;
    let movements = 0;

    for (let sale = 0; sale < 16; sale += 1) {
      rows.push({ date: iso(month, g.day(month)), time: g.time(), narration: `NIP TRF FROM ${g.pick(BUYERS)}/${g.pick(['FCMB', 'FIDELITY', 'STERLING', 'UBA'])}`, amount: g.between(25_000, 260_000, 500), reference: g.reference() });
      movements += 1;
    }

    const payments = [
      ...Array.from({ length: 5 }, () => ({ amount: g.between(150_000, 650_000, 1_000), payee: g.pick(SUPPLIERS) })),
      ...Array.from({ length: 6 }, () => ({ amount: g.between(8_000, 45_000, 500), payee: g.pick(DRIVERS) })),
      ...Array.from({ length: 4 }, () => ({ amount: g.between(1_500, 4_800), payee: g.pick(DRIVERS) })),
    ];
    payments.forEach(({ amount, payee }, index) => {
      const date = iso(month, g.day(month));
      const time = g.time();
      const ref = g.reference();
      const fee = amount > naira(50_000) ? naira(50) : amount > naira(5_000) ? naira(25) : naira(10);
      const copies = month === 8 && index === 2 ? 2 : 1;
      rows.push({ date, time, narration: `NIP TRF TO ${payee} REF ${ref}`, amount: -amount, reference: ref });
      for (let copy = 0; copy < copies; copy += 1) {
        rows.push({ date, time, narration: `NIP CHG REF ${ref}`, amount: -fee, reference: ref });
        rows.push({ date, time, narration: `VAT ON NIP CHG REF ${ref}`, amount: -vat(fee), reference: ref });
      }
      if (amount >= naira(10_000)) rows.push({ date, time, narration: `STAMP DTY REF ${ref}`, amount: -naira(50), reference: ref });
      debits += amount;
      movements += 1;
    });

    const last = iso(month, daysIn(month));
    const maintenance = Math.floor(debits / 1000);
    rows.push({ date: last, time: '23:50:00', narration: `ACCT MAINT FEE ${MONTHS[month - 1]!.toUpperCase()} 2026`, amount: -maintenance, reference: g.reference() });
    rows.push({ date: last, time: '23:50:01', narration: 'VAT ON ACCT MAINT FEE', amount: -vat(maintenance), reference: g.reference() });
    rows.push({ date: last, time: '23:55:00', narration: `SMS ALERT CHRG ${MONTHS[month - 1]!.toUpperCase()} 2026`, amount: -naira(4) * movements, reference: g.reference() });
    if (month % 3 === 0) {
      rows.push({ date: last, time: '23:56:00', narration: 'DEBIT CARD MAINT FEE', amount: -naira(150), reference: g.reference() });
      rows.push({ date: last, time: '23:56:01', narration: 'VAT ON DEBIT CARD MAINT FEE', amount: -vat(naira(150)), reference: g.reference() });
    }
  }
  return sortRows(rows);
}

function withReference(row: Row): string {
  return `${row.narration} | ${row.reference}`;
}

function adaCsv(rows: readonly Row[]): string {
  let balance = naira(18_400);
  const lines = rows.map((row) => {
    balance += row.amount;
    const date = new Date(`${row.date}T00:00:00Z`);
    const when = `${WEEKDAYS[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} 2026 ${row.time}`;
    const signed = `${row.amount < 0 ? '-' : '+'}${money(row.amount)}`;
    return [`"${when}"`, `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} 2026`, `"${withReference(row)}"`, `"${signed}"`, `"${money(balance)}"`, row.amount < 0 ? 'E-Channel' : 'Transfer', row.reference].join(',');
  });
  return ['Trans. Time,Value Date,Description,Debit/Credit(₦),Balance After(₦),Channel,Transaction Reference', ...lines].join('\r\n');
}

function musaXls(rows: readonly Row[]): string {
  let balance = naira(1_250_000);
  const cells = (values: readonly string[], tag: 'td' | 'th') => `<tr>${values.map((value) => `<${tag}>${value}</${tag}>`).join('')}</tr>`;
  const body = rows.map((row) => {
    balance += row.amount;
    const [year, month, day] = row.date.split('-');
    return cells([`${day}/${month}/${year}`, row.narration, money(row.amount), row.amount < 0 ? 'DR' : 'CR', money(balance)], 'td');
  });
  return [
    '<html><head><meta charset="utf-8"></head><body>',
    '<table>',
    cells(['Account Name: MUSA IBRAHIM TRADING', '', '', '', ''], 'td'),
    cells(['Account Type: CURRENT ACCOUNT', '', '', '', ''], 'td'),
    cells(['Statement Period: 01/01/2026 - 30/11/2026', '', '', '', ''], 'td'),
    cells(['Tran Date', 'Narration', 'Amount', 'DR/CR', 'Balance'], 'th'),
    ...body,
    '</table></body></html>',
  ].join('\n');
}

const samples = resolve(root, 'public/samples');
mkdirSync(samples, { recursive: true });
const ada = adaRows();
const musa = musaRows();
writeFileSync(resolve(samples, 'ada-wallet-statement.csv'), adaCsv(ada));
writeFileSync(resolve(samples, 'musa-trading-statement.xls'), musaXls(musa));
console.log(`Ada: ${ada.length} rows, Musa: ${musa.length} rows`);
