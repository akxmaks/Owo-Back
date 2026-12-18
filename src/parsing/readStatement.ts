import { err, ok, type Result } from '../domain/result.ts';
import { detectFormat } from './detectFormat.ts';
import type { RawTable } from './rawTable.ts';
import { parseCsv } from './sheet/parseCsv.ts';

export async function readStatement(file: File): Promise<Result<RawTable, string>> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = detectFormat(file.name, bytes);
  if (!format.ok) return format;

  try {
    if (format.value === 'csv') return ok(parseCsv(new TextDecoder().decode(bytes)));
    if (format.value === 'xlsx') {
      const { parseXlsx } = await import('./sheet/parseXlsx.ts');
      return ok(await parseXlsx(file));
    }
    const [{ readPdfTextItems }, { rowsFromTextItems }] = await Promise.all([
      import('./pdf/readPdfTextItems.ts'),
      import('./pdf/rowsFromTextItems.ts'),
    ]);
    const items = await readPdfTextItems(bytes);
    if (items.length === 0) return err('This PDF has no readable text. It may be a scanned image. Download the statement again from your bank app or use Excel/CSV.');
    return ok(rowsFromTextItems(items));
  } catch {
    return err('We could not read this file. If the PDF is password-protected, open it, save a copy without a password and try again.');
  }
}
