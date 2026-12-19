import type { IsoDate } from '../dates.ts';
import { naira, type Kobo } from '../money.ts';
import { limit2020, limit2026 } from './checks/transferFee.ts';
import { withVat } from './helpers.ts';
import { EMTL_TO, GUIDE_2020_FROM, GUIDE_2026_FROM, SOURCES, STAMP_DUTY_FROM, type SourceRef } from './sources.ts';

export const LEVY_THRESHOLD = naira(10_000);
export const LEVY = naira(50);

export interface FeeBand {
  upTo: Kobo | null;
  fee: Kobo;
}

export interface TransferCost {
  ruleSet: '2020' | '2026';
  fee: Kobo;
  vat: Kobo;
  stampDuty: Kobo;
  total: Kobo;
  receiverLevy: Kobo;
  bands: readonly FeeBand[];
  band: number;
  feeSource: SourceRef;
  levySource: SourceRef | null;
}

const BAND_EDGES: readonly (Kobo | null)[] = [naira(5_000), naira(50_000), null];

export function transferCost(amount: Kobo, date: IsoDate): TransferCost {
  const ruleSet = date >= GUIDE_2026_FROM ? '2026' : '2020';
  const limitFor = ruleSet === '2026' ? limit2026 : limit2020;
  const fee = limitFor(amount);
  const vat = withVat(fee) - fee;
  const stampDuty = date >= STAMP_DUTY_FROM && amount >= LEVY_THRESHOLD ? LEVY : 0;
  const receiverLevy = date >= GUIDE_2020_FROM && date <= EMTL_TO && amount >= LEVY_THRESHOLD ? LEVY : 0;
  const bands = BAND_EDGES.map((upTo, index) => ({ upTo, fee: limitFor(upTo ?? (BAND_EDGES[index - 1] ?? 0) + 1) }));
  const band = BAND_EDGES.findIndex((upTo) => upTo === null || amount <= upTo);

  return {
    ruleSet,
    fee,
    vat,
    stampDuty,
    total: fee + vat + stampDuty,
    receiverLevy,
    bands,
    band,
    feeSource: ruleSet === '2026' ? SOURCES.transfer2026 : SOURCES.transfer2020,
    levySource: stampDuty > 0 ? SOURCES.stampDuty : receiverLevy > 0 ? SOURCES.emtl : null,
  };
}

export function overchargeOn(charged: Kobo, cost: TransferCost): Kobo {
  return Math.max(0, charged - cost.total);
}
