import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';
import { buildDemoStatement, DEMO_ACCOUNT, type DemoRow } from './demoStatementData.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function displayDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}-${MONTHS[Number(month) - 1]}-${year}`;
}

function money(kobo: number): string {
  return kobo === 0 ? '' : (kobo / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function csv(rows: readonly DemoRow[]): string {
  const escape = (value: string) => (/[",]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  const lines = rows.map((row) =>
    [displayDate(row.date), displayDate(row.date), row.narration, money(row.debit), money(row.credit), money(row.balance)].map(escape).join(','),
  );
  return ['Trans Date,Value Date,Narration,Debit,Credit,Balance', ...lines].join('\r\n');
}

const PAGE = { width: 595.28, height: 841.89, margin: 36 };
const COLUMNS = [
  { label: 'Trans Date', x: 36, align: 'left' as const },
  { label: 'Value Date', x: 92, align: 'left' as const },
  { label: 'Narration', x: 148, align: 'left' as const, width: 210 },
  { label: 'Debit', x: 420, align: 'right' as const },
  { label: 'Credit', x: 486, align: 'right' as const },
  { label: 'Balance', x: 559, align: 'right' as const },
];
const LINE = 10;

function pdf(rows: readonly DemoRow[]): ArrayBuffer {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 0;

  const header = (first: boolean) => {
    y = PAGE.margin;
    doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(11, 61, 46).text(DEMO_ACCOUNT.bank.toUpperCase(), PAGE.margin, y + 6);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(200, 40, 30);
    doc.text('SAMPLE STATEMENT. Synthetic data for demonstration only. Not a real bank or account.', PAGE.margin, y + 20);
    y += 34;
    if (first) {
      doc.setTextColor(20, 20, 20).setFontSize(8.5);
      [
        `Account name: ${DEMO_ACCOUNT.holder}`,
        `Account number: ${DEMO_ACCOUNT.accountNumber}    Account type: ${DEMO_ACCOUNT.accountType}`,
        `Period: ${displayDate(DEMO_ACCOUNT.from)} to ${displayDate(DEMO_ACCOUNT.to)}    Opening balance: ${money(DEMO_ACCOUNT.openingBalance)}`,
      ].forEach((text) => {
        doc.text(text, PAGE.margin, y);
        y += 12;
      });
      y += 6;
    }
    doc.setFillColor(236, 228, 211).rect(PAGE.margin - 4, y - 9, PAGE.width - PAGE.margin * 2 + 8, 14, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(20, 20, 20);
    COLUMNS.forEach((column) => doc.text(column.label, column.x, y, { align: column.align }));
    doc.setFont('helvetica', 'normal');
    y += 14;
  };

  header(true);
  rows.forEach((row) => {
    const narration: string[] = doc.splitTextToSize(row.narration, COLUMNS[2]!.width!);
    if (y + narration.length * LINE > PAGE.height - PAGE.margin) {
      doc.addPage();
      header(false);
    }
    const values = [displayDate(row.date), displayDate(row.date), '', money(row.debit), money(row.credit), money(row.balance)];
    COLUMNS.forEach((column, index) => {
      if (index === 2) doc.text(narration, column.x, y);
      else doc.text(values[index]!, column.x, y, { align: column.align });
    });
    y += narration.length * LINE + 2;
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page).setFontSize(7).setTextColor(120, 120, 120);
    doc.text(`Page ${page} of ${pages}`, PAGE.width - PAGE.margin, PAGE.height - 18, { align: 'right' });
  }
  return doc.output('arraybuffer');
}

const rows = buildDemoStatement();
const outputs = {
  pdf: resolve(root, 'public/samples/demo-statement.pdf'),
  csv: resolve(root, 'public/samples/demo-statement.csv'),
};
mkdirSync(dirname(outputs.pdf), { recursive: true });
writeFileSync(outputs.pdf, Buffer.from(pdf(rows)));
writeFileSync(outputs.csv, csv(rows));
console.log(`Wrote ${rows.length} rows to ${outputs.pdf} and ${outputs.csv}`);
