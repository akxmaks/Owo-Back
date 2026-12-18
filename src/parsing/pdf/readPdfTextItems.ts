import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PdfTextItem } from './textItem.ts';

GlobalWorkerOptions.workerSrc = workerUrl;

export async function readPdfTextItems(bytes: Uint8Array, password?: string): Promise<PdfTextItem[]> {
  const task = getDocument({ data: bytes, password });
  try {
    const document = await task.promise;
    const items: PdfTextItem[] = [];

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      for (const item of content.items) {
        if (!('str' in item) || item.str.trim() === '') continue;
        items.push({
          page: pageNumber,
          x: item.transform[4] as number,
          y: item.transform[5] as number,
          width: item.width,
          text: item.str,
        });
      }
    }
    return items;
  } finally {
    await task.destroy();
  }
}
