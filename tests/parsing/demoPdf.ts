import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PdfTextItem } from '../../src/parsing/pdf/textItem.ts';

export const DEMO_PDF = resolve(__dirname, '../../public/samples/demo-statement.pdf');
export const DEMO_CSV = resolve(__dirname, '../../public/samples/demo-statement.csv');

export async function readPdfItemsInNode(path: string): Promise<PdfTextItem[]> {
  const task = getDocument({ data: new Uint8Array(readFileSync(path)) });
  const document = await task.promise;
  const items: PdfTextItem[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const content = await (await document.getPage(pageNumber)).getTextContent();
    for (const item of content.items) {
      if (!('str' in item) || item.str.trim() === '') continue;
      items.push({ page: pageNumber, x: item.transform[4], y: item.transform[5], width: item.width, text: item.str });
    }
  }
  await task.destroy();
  return items;
}
