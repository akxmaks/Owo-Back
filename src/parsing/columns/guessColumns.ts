import type { RawTable } from '../rawTable.ts';
import { guessDateOrder, isAmountLike, isDateLike, isDirectionLike, type DateOrder } from '../values.ts';
import { headerScore, roleOf, type ColumnRole } from './headerWords.ts';

export interface ColumnMapping {
  date: number;
  narration: number;
  debit: number | null;
  credit: number | null;
  amount: number | null;
  direction: number | null;
  balance: number | null;
  dateOrder: DateOrder;
}

export interface ColumnGuess {
  headerRow: number;
  headers: string[];
  mapping: ColumnMapping | null;
}

const HEADER_SEARCH_ROWS = 40;
const SAMPLE_ROWS = 200;

function findHeaderRow(rows: readonly string[][]): number {
  let best = { index: -1, score: 1 };
  rows.slice(0, HEADER_SEARCH_ROWS).forEach((row, index) => {
    const score = headerScore(row);
    if (score > best.score) best = { index, score };
  });
  return best.index;
}

function columnSamples(rows: readonly string[][], column: number): string[] {
  return rows.map((row) => row[column] ?? '').filter((cell) => cell.trim() !== '');
}

function ratio(rows: readonly string[][], column: number, test: (cell: string) => boolean): number {
  const cells = columnSamples(rows, column);
  return cells.length === 0 ? 0 : cells.filter(test).length / cells.length;
}

function findDirectionColumn(rows: readonly string[][], width: number): number | null {
  const column = Array.from({ length: width }, (_, index) => index).find((index) => ratio(rows, index, isDirectionLike) > 0.8);
  return column ?? null;
}

function guessFromContent(rows: readonly string[][], direction: number | null): Omit<ColumnMapping, 'dateOrder'> | null {
  const width = Math.max(0, ...rows.map((row) => row.length));
  const columns = Array.from({ length: width }, (_, column) => column).filter((column) => column !== direction);
  const date = columns.find((column) => ratio(rows, column, isDateLike) > 0.6);
  const numeric = columns.filter((column) => column !== date && ratio(rows, column, isAmountLike) > 0.3);
  const narration = columns
    .filter((column) => column !== date && !numeric.includes(column))
    .sort((a, b) => columnSamples(rows, b).join('').length - columnSamples(rows, a).join('').length)[0];
  if (date === undefined || narration === undefined || numeric.length === 0) return null;

  if (numeric.length >= 3 && direction === null) {
    return { date, narration, debit: numeric[0]!, credit: numeric[1]!, amount: null, direction: null, balance: numeric[numeric.length - 1]! };
  }
  return { date, narration, debit: null, credit: null, amount: numeric[0]!, direction, balance: numeric[1] ?? null };
}

export function guessColumns(table: RawTable): ColumnGuess {
  const headerRow = findHeaderRow(table.rows);
  const headers = headerRow >= 0 ? table.rows[headerRow]! : [];
  const body = table.rows.slice(headerRow + 1);
  const sample = body.slice(0, SAMPLE_ROWS);
  const width = Math.max(headers.length, ...sample.map((row) => row.length));
  const direction = findDirectionColumn(sample, width);

  const withRole = (role: ColumnRole): number | null => {
    const index = headers.findIndex((header, column) => column !== direction && roleOf(header) === role);
    return index >= 0 ? index : null;
  };

  const byHeader =
    headerRow >= 0
      ? {
          date: withRole('date') ?? withRole('valueDate'),
          narration: withRole('narration'),
          debit: withRole('debit'),
          credit: withRole('credit'),
          amount: withRole('amount'),
          balance: withRole('balance'),
        }
      : null;

  const split =
    byHeader !== null &&
    ((byHeader.debit !== null && byHeader.credit !== null) ||
      ((byHeader.debit !== null || byHeader.credit !== null) && byHeader.amount === null));
  const hasMoney = byHeader !== null && (split || byHeader.amount !== null);
  const resolved =
    byHeader && byHeader.date !== null && byHeader.narration !== null && hasMoney
      ? {
          date: byHeader.date,
          narration: byHeader.narration,
          debit: split ? byHeader.debit : null,
          credit: split ? byHeader.credit : null,
          amount: split ? null : byHeader.amount,
          direction: split ? null : direction,
          balance: byHeader.balance,
        }
      : guessFromContent(sample, direction);

  if (!resolved) return { headerRow, headers, mapping: null };
  return {
    headerRow,
    headers,
    mapping: { ...resolved, dateOrder: guessDateOrder(columnSamples(body, resolved.date)) },
  };
}
