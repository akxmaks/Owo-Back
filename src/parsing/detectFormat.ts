import { err, ok, type Result } from '../domain/result.ts';
import type { StatementFormat } from './rawTable.ts';

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

export function detectFormat(fileName: string, bytes: Uint8Array): Result<StatementFormat, string> {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return ok('pdf');
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return ok('xlsx');
  if (/\.(csv|txt)$/i.test(fileName)) return ok('csv');
  if (/\.xls$/i.test(fileName)) return err('Old .xls files are not supported yet. Save it as .xlsx or CSV and try again.');

  const sample = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 2048));
  return /[,;\t]/.test(sample) && !sample.includes('\u0000')
    ? ok('csv')
    : err('This file type is not supported. Upload a PDF, Excel (.xlsx) or CSV statement.');
}
