import { err, ok, type Result } from '../domain/result.ts';
import { detectFormat } from './detectFormat.ts';
import type { RawTable } from './rawTable.ts';
import { parseCsv } from './sheet/parseCsv.ts';
import { parseMarkupTable } from './sheet/parseMarkupTable.ts';

export type ReadProblem = 'locked' | 'wrong_password' | 'failed';

export interface ReadError {
  problem: ReadProblem;
  message: string;
}

const NEEDS_PASSWORD = 1;

function failed(message: string): Result<never, ReadError> {
  return err({ problem: 'failed', message });
}

function passwordProblem(error: unknown): ReadProblem | null {
  if (typeof error !== 'object' || error === null || !('name' in error) || error.name !== 'PasswordException') return null;
  return 'code' in error && error.code === NEEDS_PASSWORD ? 'locked' : 'wrong_password';
}

export async function readStatement(file: File, password?: string): Promise<Result<RawTable, ReadError>> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = detectFormat(file.name, bytes);
  if (!format.ok) return failed(format.error);

  try {
    if (format.value === 'csv') return ok(parseCsv(new TextDecoder().decode(bytes)));
    if (format.value === 'markup') return ok(parseMarkupTable(new TextDecoder().decode(bytes)));
    if (format.value === 'xlsx') {
      const { parseXlsx } = await import('./sheet/parseXlsx.ts');
      return ok(await parseXlsx(file));
    }
    const [{ readPdfTextItems }, { rowsFromTextItems }] = await Promise.all([
      import('./pdf/readPdfTextItems.ts'),
      import('./pdf/rowsFromTextItems.ts'),
    ]);
    const items = await readPdfTextItems(bytes, password);
    if (items.length === 0) {
      return failed('This PDF has no readable text. It may be a scanned image. Download the statement again from your bank app or use Excel or CSV.');
    }
    return ok(rowsFromTextItems(items));
  } catch (error) {
    const problem = passwordProblem(error);
    if (problem) return err({ problem, message: 'This statement is locked with a password.' });
    return failed('We could not read this file. Download the statement again from your bank app, or try Excel or CSV.');
  }
}
