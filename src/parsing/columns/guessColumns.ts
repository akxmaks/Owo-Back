import type { RawTable } from '../rawTable.ts';
import { guessDateOrder, isAmountLike, isDateLike, type DateOrder } from '../values.ts';
import { headerScore, roleOf, type ColumnRole } from './headerWords.ts';

export interface ColumnMapping {
  date: number;
  narration: number;
  debit: number | null;
  credit: number | null;
  amount: number | null;
  balance: number | null;
  dateOrder: DateOrder;
}

export interface ColumnGuess {
  headerRow: number;
  headers: string[];
  mapping: ColumnMapping | null;
}

const HEADER_SEARCH_ROWS = 40;

function findHeaderRow(rows: readonly string[][]): number {
  let best = { index: -1, score: 1 };
  rows.slice(0, HEADER_SEARCH_ROWS).forEach((row, index) => {
    const score = headerScore(row);
    if (score > best.score) best = { index, score };
  });
  return best.index;
}

function firstWithRole(headers: readonly string[], role: ColumnRole): number | null {
  const index = headers.findIndex((header) => roleOf(header) === role);
  return index >= 0 ? index : null;
}

function columnSamples(rows: readonly string[][], column: number): string[] {
  return rows.map((row) => row[column] ?? '').filter((cell) => cell !== '');
}

function guessFromContent(rows: readonly string[][]): Omit<ColumnMapping, 'dateOrder'> | null {
  const width = Math.max(0, ...rows.map((row) => row.length));
  const ratio = (column: number, test: (cell: string) => boolean) => {
    const cells = columnSamples(rows, column);
    return cells.length === 0 ? 0 : cells.filter(test).length / cells.length;
  };
  const columns = Array.from({ length: width }, (_, column) => column);
  const date = columns.find((column) => ratio(column, isDateLike) > 0.6);
  const numeric = columns.filter((column) => column !== date && ratio(column, isAmountLike) > 0.3);
  const narration = columns
    .filter((column) => column !== date && !numeric.includes(column))
    .sort((a, b) => columnSamples(rows, b).join('').length - columnSamples(rows, a).join('').length)[0];
  if (date === undefined || narration === undefined || numeric.length === 0) return null;

  if (numeric.length >= 3) {
    return { date, narration, debit: numeric[0]!, credit: numeric[1]!, amount: null, balance: numeric[numeric.length - 1]! };
  }
  return { date, narration, debit: null, credit: null, amount: numeric[0]!, balance: numeric[1] ?? null };
}

export function guessColumns(table: RawTable): ColumnGuess {
  const headerRow = findHeaderRow(table.rows);
  const headers = headerRow >= 0 ? table.rows[headerRow]! : [];
  const body = table.rows.slice(headerRow + 1);

  const byHeader =
    headerRow >= 0
      ? {
          date: firstWithRole(headers, 'date') ?? firstWithRole(headers, 'valueDate'),
          narration: firstWithRole(headers, 'narration'),
          debit: firstWithRole(headers, 'debit'),
          credit: firstWithRole(headers, 'credit'),
          amount: firstWithRole(headers, 'amount'),
          balance: firstWithRole(headers, 'balance'),
        }
      : null;

  const hasMoney = byHeader && (byHeader.amount !== null || byHeader.debit !== null || byHeader.credit !== null);
  const resolved =
    byHeader && byHeader.date !== null && byHeader.narration !== null && hasMoney
      ? {
          ...byHeader,
          date: byHeader.date,
          narration: byHeader.narration,
          amount: byHeader.debit !== null || byHeader.credit !== null ? null : byHeader.amount,
        }
      : guessFromContent(body);

  if (!resolved) return { headerRow, headers, mapping: null };
  return {
    headerRow,
    headers,
    mapping: { ...resolved, dateOrder: guessDateOrder(columnSamples(body, resolved.date)) },
  };
}
