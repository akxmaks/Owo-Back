import { describe, expect, it } from 'vitest';
import { classifyAll } from '../../src/domain/classify/classifyTransaction.ts';
import { linkFees } from '../../src/domain/link/linkFees.ts';
import { isFee } from '../../src/domain/transaction.ts';
import { statement } from './fixtures.ts';

function links(rows: Parameters<typeof statement>[0]) {
  return Object.fromEntries(
    linkFees(classifyAll(statement(rows)))
      .filter(isFee)
      .map((fee) => [fee.id, `${fee.parentId}:${fee.linkConfidence}`]),
  );
}

describe('linkFees', () => {
  it('links fees to the transfer just before them in an oldest-first statement', () => {
    expect(
      links([
        ['2026-06-01', 'MOBILE TRF TO EMEKA', 20000],
        ['2026-06-01', 'NIP CHARGE', 10],
        ['2026-06-01', 'VAT ON NIP CHARGE', 0.75],
        ['2026-06-02', 'MOBILE TRF TO ADA', 3000],
        ['2026-06-02', 'NIP CHARGE', 10],
      ]),
    ).toEqual({ t2: 't1:adjacent', t3: 't2:adjacent', t5: 't4:adjacent' });
  });

  it('links fees to the transfer just after them in a newest-first statement', () => {
    expect(
      links([
        ['2026-06-02', 'NIP CHARGE', 10],
        ['2026-06-02', 'MOBILE TRF TO ADA', 3000],
        ['2026-06-01', 'NIP CHARGE', 10],
        ['2026-06-01', 'MOBILE TRF TO EMEKA', 20000],
      ]),
    ).toEqual({ t1: 't2:adjacent', t3: 't4:adjacent' });
  });

  it('prefers a shared reference over adjacency', () => {
    expect(
      links([
        ['2026-06-01', 'NIP TRF TO EMEKA REF 99887766554', 20000],
        ['2026-06-01', 'NIP TRF TO ADA REF 11223344556', 3000],
        ['2026-06-01', 'NIP CHARGE REF 99887766554', 10],
      ]),
    ).toEqual({ t3: 't1:reference' });
  });

  it('never links a fee to a transaction on another day', () => {
    expect(
      links([
        ['2026-06-01', 'MOBILE TRF TO EMEKA', 20000],
        ['2026-06-02', 'NIP CHARGE', 10],
      ]),
    ).toEqual({ t2: 'null:null' });
  });
});
