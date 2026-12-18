import { describe, expect, it } from 'vitest';
import { formatNaira, naira, perMille, shareOf } from '../../src/domain/money.ts';

describe('money', () => {
  it('stores naira as integer kobo', () => {
    expect(naira(26.875)).toBe(2688);
    expect(naira(50)).toBe(5000);
  });

  it('formats kobo as naira', () => {
    expect(formatNaira(1_874_000)).toBe('₦18,740.00');
    expect(formatNaira(1_874_050, { whole: true })).toBe('₦18,741');
  });

  it('computes per mille caps', () => {
    expect(perMille(naira(100_000), 0.5)).toBe(naira(50));
    expect(perMille(naira(100_000), 1)).toBe(naira(100));
  });

  it('splits an amount proportionally', () => {
    expect(shareOf(188, 1500, 2500)).toBe(113);
    expect(shareOf(188, 5000, 2500)).toBe(188);
    expect(shareOf(188, 100, 0)).toBe(0);
  });
});
