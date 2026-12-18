import { readSheet, type CellValue } from 'read-excel-file/browser';
import type { RawTable } from '../rawTable.ts';

function cellText(value: CellValue | null): string {
  if (value === null) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

export async function parseXlsx(input: Blob | ArrayBuffer): Promise<RawTable> {
  const sheet = await readSheet(input instanceof Blob ? input : new Blob([input]));
  return {
    format: 'xlsx',
    rows: sheet.map((row) => row.map(cellText)).filter((row) => row.some((cell) => cell !== '')),
  };
}
