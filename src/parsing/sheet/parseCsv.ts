import Papa from 'papaparse';
import type { RawTable } from '../rawTable.ts';

export function parseCsv(text: string): RawTable {
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ''), { skipEmptyLines: 'greedy' });
  return {
    format: 'csv',
    rows: parsed.data.map((row) => row.map((cell) => String(cell ?? '').trim())),
  };
}
