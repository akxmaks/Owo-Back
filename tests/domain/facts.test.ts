import { describe, expect, it } from 'vitest';
import { bankFeesAfter, bankFeesPerSecond } from '../../src/domain/facts.ts';

describe('bank fee pace', () => {
  it('spreads ₦521.79 billion over the 273 days of January to September 2026', () => {
    expect(Math.round(bankFeesPerSecond() / 100)).toBe(22_122);
    expect(bankFeesAfter(60)).toBe(Math.floor(60 * bankFeesPerSecond()));
    expect(bankFeesAfter(-5)).toBe(0);
  });
});
