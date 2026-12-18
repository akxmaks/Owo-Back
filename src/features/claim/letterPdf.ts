import { jsPDF } from 'jspdf';

const PAGE = { margin: 56, width: 595.28, height: 841.89 };
const LINE = 15;

function pdfSafe(text: string): string {
  return text
    .replace(/₦/g, 'NGN ')
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...');
}

export function letterPdf(letter: string): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const textWidth = PAGE.width - PAGE.margin * 2;
  doc.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(23, 32, 27);

  let y = PAGE.margin;
  for (const paragraph of pdfSafe(letter).split('\n')) {
    const lines: string[] = paragraph === '' ? [''] : doc.splitTextToSize(paragraph, textWidth);
    for (const line of lines) {
      if (y > PAGE.height - PAGE.margin) {
        doc.addPage();
        y = PAGE.margin;
      }
      const isSubject = line.startsWith('Subject:');
      doc.setFont('helvetica', isSubject ? 'bold' : 'normal');
      doc.text(line, PAGE.margin, y);
      y += LINE;
    }
  }
  return doc.output('blob');
}
