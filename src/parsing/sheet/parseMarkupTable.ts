import type { RawTable } from '../rawTable.ts';

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code.startsWith('#x') || code.startsWith('#X')) return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code.startsWith('#')) return String.fromCodePoint(Number(code.slice(1)));
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

function cellText(markup: string): string {
  return decodeEntities(markup.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function attribute(attributes: string, name: string): number | null {
  const value = attributes.match(new RegExp(`${name}\\s*=\\s*["']?(\\d+)`, 'i'))?.[1];
  return value ? Number(value) : null;
}

function htmlRows(text: string): string[][] {
  return [...text.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) =>
    [...row!.matchAll(/<t[dh]\b([^>]*)>([\s\S]*?)<\/t[dh]>/gi)].flatMap(([, attributes, content]) => {
      const span = Math.max(1, attribute(attributes!, 'colspan') ?? 1);
      return [cellText(content!), ...Array<string>(span - 1).fill('')];
    }),
  );
}

function spreadsheetXmlRows(text: string): string[][] {
  return [...text.matchAll(/<(?:ss:)?Row\b[^>]*>([\s\S]*?)<\/(?:ss:)?Row>/g)].map(([, row]) => {
    const cells: string[] = [];
    for (const [, attributes, content = ''] of row!.matchAll(/<(?:ss:)?Cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:ss:)?Cell>)/g)) {
      const index = attribute(attributes!, 'ss:Index');
      while (index !== null && cells.length < index - 1) cells.push('');
      const data = content.match(/<(?:ss:)?Data\b[^>]*>([\s\S]*?)<\/(?:ss:)?Data>/)?.[1] ?? '';
      cells.push(cellText(data));
    }
    return cells;
  });
}

export function isMarkupTable(text: string): boolean {
  const head = text.slice(0, 200_000).toLowerCase();
  return /<table\b|<tr\b/.test(head) || /urn:schemas-microsoft-com:office:spreadsheet|<workbook\b/.test(head);
}

export function parseMarkupTable(text: string): RawTable {
  const rows = /<tr\b/i.test(text) ? htmlRows(text) : spreadsheetXmlRows(text);
  return { format: 'markup', rows: rows.filter((row) => row.some((cell) => cell !== '')) };
}
