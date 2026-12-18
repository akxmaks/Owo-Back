import { err, ok, type Result } from '../domain/result.ts';
import type { StatementFormat } from './rawTable.ts';
import { isMarkupTable } from './sheet/parseMarkupTable.ts';

const PDF = [0x25, 0x50, 0x44, 0x46];
const ZIP = [0x50, 0x4b, 0x03, 0x04];
const OLD_EXCEL = [0xd0, 0xcf, 0x11, 0xe0];

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

export function detectFormat(fileName: string, bytes: Uint8Array): Result<StatementFormat, string> {
  if (startsWith(bytes, PDF)) return ok('pdf');
  if (startsWith(bytes, ZIP)) return ok('xlsx');
  if (startsWith(bytes, OLD_EXCEL)) {
    return err('Old Excel (.xls) files are not supported yet. Open it in Excel or Google Sheets, save it as .xlsx or CSV and try again.');
  }

  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 200_000));
  if (isMarkupTable(text)) return ok('markup');
  if (/\.(csv|txt)$/i.test(fileName)) return ok('csv');

  const sample = text.slice(0, 2048);
  return /[,;\t]/.test(sample) && !sample.includes('\u0000')
    ? ok('csv')
    : err('This file type is not supported. Upload a PDF, Excel (.xlsx) or CSV statement.');
}
