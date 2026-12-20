import type { IsoDate } from '../../domain/dates.ts';
import { formatNaira, type Kobo } from '../../domain/money.ts';
import { EMTL_TO, GUIDE_2020_TO, GUIDE_2026_FROM } from '../../domain/rules/sources.ts';
import { transferCost } from '../../domain/rules/transferCost.ts';
import { vars } from '../../ui/useSheet.ts';

function stripes(color: string) {
  return { backgroundImage: `repeating-linear-gradient(135deg, var(--color-${color}) 0 1.5px, transparent 1.5px 4.5px)` };
}

const PERIODS: readonly { label: string; until: IsoDate; on: IsoDate }[] = [
  { label: '2020 – 2025', until: EMTL_TO, on: EMTL_TO },
  { label: 'Jan – Apr 2026', until: GUIDE_2020_TO, on: GUIDE_2020_TO },
  { label: 'From May 2026', until: '9999-12-31', on: GUIDE_2026_FROM },
];

export function FeeHistory({ amount, date }: { amount: Kobo; date: IsoDate }) {
  const costs = PERIODS.map((period) => transferCost(amount, period.on));
  const highest = Math.max(1, ...costs.map((cost) => cost.total));
  const current = PERIODS.findIndex((period) => date <= period.until);

  return (
    <div className="border-t border-rule px-5 pb-5 pt-4 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-medium">The same transfer over time</p>
        <p className="mono flex items-center gap-3 text-[0.66rem] text-ink-soft" aria-hidden>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="size-2 bg-flag" />
            Fee + VAT
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="size-2 border border-flag" style={stripes('flag')} />
            Stamp duty
          </span>
        </p>
      </div>
      <ol className="mt-3 grid grid-cols-3 gap-3">
        {PERIODS.map((period, index) => {
          const cost = costs[index]!;
          const fee = cost.fee + cost.vat;
          const active = index === current;
          return (
            <li key={period.label} className="min-w-0" aria-current={active ? 'true' : undefined}>
              <p className={`mono text-[0.82rem] tabular ${active ? 'font-medium text-flag' : 'text-ink'}`}>
                {cost.total === 0 ? 'Free' : formatNaira(cost.total)}
              </p>
              <div className="mt-1.5 flex h-20 items-end border-b border-line">
                <div
                  className="draw-y flex w-full flex-col justify-end transition-[height] duration-500"
                  style={{
                    ...vars({ '--i': index, '--step': '120ms', '--at': '200ms' }),
                    height: `${(cost.total / highest) * 100}%`,
                    transformOrigin: '50% 100%',
                  }}
                >
                  {cost.stampDuty > 0 && (
                    <span
                      className={`block w-full border border-b-0 transition-[height] duration-500 ${active ? 'border-flag' : 'border-context'}`}
                      style={{ ...stripes(active ? 'flag' : 'context'), height: `${(cost.stampDuty / Math.max(1, cost.total)) * 100}%` }}
                    />
                  )}
                  {fee > 0 && (
                    <span
                      className={`block w-full transition-[height,background-color] duration-500 ${active ? 'bg-flag' : 'bg-context'}`}
                      style={{ height: `${(fee / Math.max(1, cost.total)) * 100}%` }}
                    />
                  )}
                </div>
              </div>
              <p className={`mt-1.5 text-[0.72rem] leading-tight ${active ? 'text-ink' : 'text-ink-soft'}`}>{period.label}</p>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[0.78rem] leading-relaxed text-ink-soft">
        {costs[0]!.receiverLevy > 0
          ? 'Until 2025 the receiver paid the ₦50 levy. In 2026 the sender pays ₦50 stamp duty instead, and from May the fees went down.'
          : 'Under ₦10,000 there is no stamp duty, so only the fee changed: it went down from May 2026.'}
      </p>
    </div>
  );
}
