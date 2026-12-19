import { useEffect, useRef, useState } from 'react';
import { formatNaira, type Kobo } from '../../domain/money.ts';
import type { MonthBar } from './summarize.ts';

const DEFAULT_WIDTH = 640;
const HEIGHT = 230;
const PAD = { top: 28, right: 8, bottom: 30, left: 48 };
const MAX_BAR = 22;
const GAP = 2;
const GUIDE_MONTH = '2026-05';

function monthLabel(month: string) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(240, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceMax(value: Kobo): Kobo {
  const naira = value / 100;
  const step = naira <= 1000 ? 250 : naira <= 5000 ? 1000 : naira <= 20000 ? 5000 : 10000;
  return Math.max(step, Math.ceil(naira / step) * step) * 100;
}

function topRounded(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, height, width / 2);
  return `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`;
}

export function ChargesByMonth({ bars }: { bars: readonly MonthBar[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [frame, WIDTH] = useWidth<HTMLDivElement>();
  if (bars.length === 0) return null;

  const max = niceMax(Math.max(...bars.map((bar) => bar.feesKobo)));
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotWidth / bars.length;
  const BAR = Math.min(MAX_BAR, Math.max(6, slot * 0.62));
  const labelEvery = slot < 24 ? 2 : 1;
  const y = (value: Kobo) => PAD.top + plotHeight - (value / max) * plotHeight;
  const ticks = [0, max / 2, max];
  const guideIndex = bars.findIndex((bar) => bar.month >= GUIDE_MONTH);
  const showGuide = guideIndex > 0;
  const guideX = PAD.left + guideIndex * slot;
  const guideLabel = WIDTH < 420 ? 'New CBN guide' : 'New CBN guide, 1 May 2026';
  const guideFitsRight = guideX + 6 + guideLabel.length * 6.6 <= WIDTH;
  const activeBar = active !== null ? bars[active] : null;

  return (
    <figure>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-soft">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-[2px] bg-stamp" aria-hidden />
          May be owed
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-[2px] bg-context" aria-hidden />
          Other charges
        </span>
      </div>

      <div ref={frame} className="relative mt-3">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          width={WIDTH}
          height={HEIGHT}
          className="block w-full"
          role="img"
          aria-label="Bank charges by month, split into what may be owed and other charges"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--color-rule)" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-ink-soft text-[12px] tabular">
                {formatNaira(tick, { whole: true })}
              </text>
            </g>
          ))}

          {bars.map((bar, index) => {
            const x = PAD.left + index * slot + (slot - BAR) / 2;
            const owedTop = y(bar.owedKobo);
            const feesTop = y(bar.feesKobo);
            const otherHeight = owedTop - feesTop - (bar.owedKobo > 0 ? GAP : 0);
            return (
              <g key={bar.month} opacity={active === null || active === index ? 1 : 0.45}>
                {bar.owedKobo > 0 && (
                  <path d={topRounded(x, owedTop, BAR, y(0) - owedTop, otherHeight > 0.5 ? 0 : 4)} fill="var(--color-stamp)" />
                )}
                {otherHeight > 0.5 && <path d={topRounded(x, feesTop, BAR, otherHeight, 4)} fill="var(--color-context)" />}
                {index % labelEvery === 0 && (
                  <text x={x + BAR / 2} y={HEIGHT - 10} textAnchor="middle" className="fill-ink-soft text-[12px]">
                    {monthLabel(bar.month)}
                  </text>
                )}
                <rect
                  x={PAD.left + index * slot}
                  y={PAD.top}
                  width={slot}
                  height={plotHeight}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${monthLabel(bar.month)}: charges ${formatNaira(bar.feesKobo)}, may be owed ${formatNaira(bar.owedKobo)}`}
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                />
              </g>
            );
          })}

          {showGuide && (
            <g pointerEvents="none">
              <line
                x1={guideX}
                x2={guideX}
                y1={PAD.top - 14}
                y2={y(0)}
                stroke="var(--color-ink-soft)"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <text
                x={guideX + (guideFitsRight ? 6 : -6)}
                y={PAD.top - 16}
                textAnchor={guideFitsRight ? 'start' : 'end'}
                className="fill-ink-soft text-[12px]"
              >
                {guideLabel}
              </text>
            </g>
          )}
        </svg>

        {activeBar && active !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-max rounded-[3px] bg-ink px-3 py-2 text-xs text-paper shadow-lg"
            style={{ left: `${((PAD.left + (active + 0.5) * slot) / WIDTH) * 100}%`, transform: 'translateX(-50%)' }}
          >
            <p className="font-semibold">
              {monthLabel(activeBar.month)} {activeBar.month.slice(0, 4)}
            </p>
            <p className="mono">Charges {formatNaira(activeBar.feesKobo)}</p>
            <p className="mono">May be owed {formatNaira(activeBar.owedKobo)}</p>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>Bank charges by month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">All charges</th>
            <th scope="col">May be owed</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.month}>
              <th scope="row">{bar.month}</th>
              <td>{formatNaira(bar.feesKobo)}</td>
              <td>{formatNaira(bar.owedKobo)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
