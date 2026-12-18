import { describe, expect, it } from 'vitest';
import { detectFormat } from '../../src/parsing/detectFormat.ts';
import { parseMarkupTable } from '../../src/parsing/sheet/parseMarkupTable.ts';

const encode = (text: string) => new TextEncoder().encode(text);

describe('markup statements saved as .xls', () => {
  const html = `<html><head><style>td{}</style></head><body><table>
    <tr><th colspan="2">Statement&nbsp;of&nbsp;Account</th><th>Ada &amp; Sons</th></tr>
    <tr><td>Date</td><td>Narration</td><td>Debit</td></tr>
    <tr><td>02-Jun-2026</td><td>NIP<br>CHARGE</td><td>&#8358;10.00</td></tr>
  </table></body></html>`;

  it('detects an HTML table even with an .xls name', () => {
    expect(detectFormat('statement.xls', encode(html))).toEqual({ ok: true, value: 'markup' });
  });

  it('reads cells, entities, line breaks and column spans', () => {
    expect(parseMarkupTable(html).rows).toEqual([
      ['Statement of Account', '', 'Ada & Sons'],
      ['Date', 'Narration', 'Debit'],
      ['02-Jun-2026', 'NIP CHARGE', '₦10.00'],
    ]);
  });

  it('reads Excel 2003 XML spreadsheets with skipped cells', () => {
    const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
      <Worksheet><Table>
        <Row><Cell><Data ss:Type="String">Date</Data></Cell><Cell><Data ss:Type="String">Narration</Data></Cell><Cell><Data ss:Type="String">Debit</Data></Cell></Row>
        <Row><Cell><Data ss:Type="DateTime">2026-06-02T00:00:00.000</Data></Cell><Cell ss:Index="3"><Data ss:Type="Number">10</Data></Cell></Row>
      </Table></Worksheet></Workbook>`;
    expect(detectFormat('statement.xls', encode(xml))).toEqual({ ok: true, value: 'markup' });
    expect(parseMarkupTable(xml).rows).toEqual([
      ['Date', 'Narration', 'Debit'],
      ['2026-06-02T00:00:00.000', '', '10'],
    ]);
  });

  it('explains that binary .xls files need converting', () => {
    const result = detectFormat('statement.xls', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
    expect(result.ok).toBe(false);
  });
});
