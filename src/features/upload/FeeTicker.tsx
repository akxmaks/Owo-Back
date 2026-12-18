import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BANK_FEES_2026, bankFeesAfter, bankFeesPerSecond } from '../../domain/facts.ts';
import { formatNaira } from '../../domain/money.ts';

const FAST_TICK_MS = 60;
const CALM_TICK_MS = 1000;

export function FeeTicker() {
  const reduceMotion = useReducedMotion();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => setSeconds((performance.now() - start) / 1000), reduceMotion ? CALM_TICK_MS : FAST_TICK_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <div className="flex gap-3">
      <span className="relative mt-1.5 flex size-2.5 shrink-0" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-flag opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2.5 rounded-full bg-flag" />
      </span>
      <p className="min-w-0">
        <span className="block text-sm text-ink-soft">Since you opened this page, eight Nigerian banking groups have earned</span>
        <span className="tabular block text-[clamp(1.9rem,7vw,2.75rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink" aria-hidden>
          {formatNaira(bankFeesAfter(seconds), { whole: true })}
        </span>
        <span className="sr-only">about {formatNaira(bankFeesPerSecond(), { whole: true })} every second</span>
        <span className="block max-w-[52ch] text-sm leading-relaxed text-ink-soft">
          in e-banking and card fees. That is their 2026 pace: {BANK_FEES_2026.totalLabel} in {BANK_FEES_2026.period}.{' '}
          <a href={BANK_FEES_2026.source.url} target="_blank" rel="noreferrer" className="font-medium text-flag underline underline-offset-2">
            Source
          </a>
        </span>
      </p>
    </div>
  );
}
