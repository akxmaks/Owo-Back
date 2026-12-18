import { headerScore, NUMERIC_ROLES, roleOf, type ColumnRole } from '../columns/headerWords.ts';
import type { RawTable } from '../rawTable.ts';
import { isAmountLike, isDateLike } from '../values.ts';
import type { PdfTextItem } from './textItem.ts';

interface Line {
  page: number;
  y: number;
  items: PdfTextItem[];
}

interface Column {
  label: string;
  role: ColumnRole | null;
  left: number;
  right: number;
}

const SAME_LINE = 2.5;
const HEADER_WORD_GAP = 6;
const CONTINUATION_GAP_FACTOR = 2.2;

function groupLines(items: readonly PdfTextItem[]): Line[] {
  const sorted = [...items].sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
  const lines: Line[] = [];
  for (const item of sorted) {
    const line = lines[lines.length - 1];
    if (line && line.page === item.page && Math.abs(line.y - item.y) <= SAME_LINE) line.items.push(item);
    else lines.push({ page: item.page, y: item.y, items: [item] });
  }
  for (const line of lines) line.items.sort((a, b) => a.x - b.x);
  return lines;
}

function lineText(line: Line): string[] {
  return line.items.map((item) => item.text.trim());
}

function headerColumns(line: Line): Column[] {
  const columns: Column[] = [];
  for (const item of line.items) {
    const last = columns[columns.length - 1];
    if (last && item.x - last.right < HEADER_WORD_GAP) {
      last.label = `${last.label} ${item.text.trim()}`;
      last.right = item.x + item.width;
    } else {
      columns.push({ label: item.text.trim(), role: null, left: item.x, right: item.x + item.width });
    }
  }
  return columns.map((column) => ({ ...column, role: roleOf(column.label) }));
}

function columnFor(item: PdfTextItem, columns: readonly Column[]): number {
  if (isAmountLike(item.text)) {
    const right = item.x + item.width;
    const numeric = columns
      .map((column, index) => ({ column, index }))
      .filter(({ column }) => column.role !== null && NUMERIC_ROLES.has(column.role));
    if (numeric.length > 0) {
      return numeric.reduce((best, next) =>
        Math.abs(next.column.right - right) < Math.abs(best.column.right - right) ? next : best,
      ).index;
    }
  }
  let index = 0;
  for (let candidate = 0; candidate < columns.length; candidate += 1) {
    if (item.x >= columns[candidate]!.left - HEADER_WORD_GAP) index = candidate;
  }
  return index;
}

function cellsFor(line: Line, columns: readonly Column[]): string[] {
  const cells = columns.map(() => '');
  for (const item of line.items) {
    const index = columnFor(item, columns);
    cells[index] = cells[index] ? `${cells[index]} ${item.text.trim()}` : item.text.trim();
  }
  return cells;
}

function typicalGap(lines: readonly Line[]): number {
  const gaps = lines
    .slice(1)
    .map((line, index) => (line.page === lines[index]!.page ? lines[index]!.y - line.y : 0))
    .filter((gap) => gap > 0)
    .sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)] ?? 12;
}

export function rowsFromTextItems(items: readonly PdfTextItem[]): RawTable {
  const lines = groupLines(items);
  const headerIndex = lines.findIndex((line) => headerScore(lineText(line)) >= 3);
  if (headerIndex < 0) return { format: 'pdf', rows: lines.map(lineText) };

  const columns = headerColumns(lines[headerIndex]!);
  const dateColumn = Math.max(0, columns.findIndex((column) => column.role === 'date'));
  const narrationColumn = columns.findIndex((column) => column.role === 'narration');
  const maxGap = typicalGap(lines) * CONTINUATION_GAP_FACTOR;

  const preamble = lines.slice(0, headerIndex).map((line) => [lineText(line).join(' ')]);
  const rows: string[][] = [...preamble, columns.map((column) => column.label)];
  let previous: Line | null = null;

  for (const line of lines.slice(headerIndex + 1)) {
    if (headerScore(lineText(line)) >= 3) {
      previous = null;
      continue;
    }
    const cells = cellsFor(line, columns);
    if (isDateLike(cells[dateColumn] ?? '')) {
      rows.push(cells);
      previous = line;
      continue;
    }
    const continues = previous && previous.page === line.page && previous.y - line.y <= maxGap;
    const onlyNarration = narrationColumn >= 0 && cells.every((cell, index) => index === narrationColumn || cell === '');
    if (continues && onlyNarration && cells[narrationColumn]) {
      const last = rows[rows.length - 1]!;
      last[narrationColumn] = `${last[narrationColumn]} ${cells[narrationColumn]}`.trim();
      previous = line;
    }
  }

  return { format: 'pdf', rows };
}
