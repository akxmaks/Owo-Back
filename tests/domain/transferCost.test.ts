import { describe, expect, it } from 'vitest';
import { naira } from '../../src/domain/money.ts';
import { overchargeOn, transferCost } from '../../src/domain/rules/transferCost.ts';

describe('transferCost', () => {
  it('makes small transfers free under the 2026 guide', () => {
    const cost = transferCost(naira(5_000), '2026-06-01');
    expect(cost.ruleSet).toBe('2026');
    expect(cost.total).toBe(0);
    expect(cost.band).toBe(0);
  });

  it('adds VAT and stamp duty to a mid-size 2026 transfer', () => {
    const cost = transferCost(naira(20_000), '2026-06-01');
    expect(cost.fee).toBe(naira(10));
    expect(cost.vat).toBe(75);
    expect(cost.stampDuty).toBe(naira(50));
    expect(cost.total).toBe(naira(60.75));
    expect(cost.band).toBe(1);
  });

  it('uses the 2020 limits before 1 May 2026, with stamp duty from January', () => {
    const cost = transferCost(naira(20_000), '2026-03-01');
    expect(cost.ruleSet).toBe('2020');
    expect(cost.fee).toBe(naira(25));
    expect(cost.vat).toBe(188);
    expect(cost.stampDuty).toBe(naira(50));
    expect(cost.receiverLevy).toBe(0);
  });

  it('puts the 2025 levy on the receiver, not the sender', () => {
    const cost = transferCost(naira(20_000), '2025-06-01');
    expect(cost.stampDuty).toBe(0);
    expect(cost.receiverLevy).toBe(naira(50));
    expect(cost.total).toBe(naira(25) + 188);
  });

  it('exempts transfers below ₦10,000 from stamp duty', () => {
    expect(transferCost(naira(9_999.99), '2026-06-01').stampDuty).toBe(0);
    expect(transferCost(naira(10_000), '2026-06-01').stampDuty).toBe(naira(50));
  });

  it('lists the three bands of the rule in force', () => {
    expect(transferCost(naira(80_000), '2026-06-01').bands.map((band) => band.fee)).toEqual([0, naira(10), naira(50)]);
    expect(transferCost(naira(80_000), '2024-06-01').bands.map((band) => band.fee)).toEqual([naira(10), naira(25), naira(50)]);
    expect(transferCost(naira(80_000), '2026-06-01').band).toBe(2);
  });

  it('measures what a bank took above the limit', () => {
    const cost = transferCost(naira(3_000), '2026-06-01');
    expect(overchargeOn(naira(10.75), cost)).toBe(naira(10.75));
    expect(overchargeOn(naira(0), cost)).toBe(0);
  });
});
