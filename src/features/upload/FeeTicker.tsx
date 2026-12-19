import { useReducedMotion } from 'motion/react';
import { BANK_FEES_2026, bankFeesAfter, bankFeesPerSecond } from '../../domain/facts.ts';
import { formatNaira } from '../../domain/money.ts';
import { ExternalIcon } from '../../ui/ExternalIcon.tsx';
import { useElapsedSeconds } from '../../ui/useElapsed.ts';

const FAST_TICK_MS = 60;
const CALM_TICK_MS = 1000;

export function FeeTicker() {
  const reduceMotion = useReducedMotion();
  const seconds = useElapsedSeconds(reduceMotion ? CALM_TICK_MS : FAST_TICK_MS);

  return (
    <p className="flex max-w-[64ch] gap-3 leading-relaxed text-ink-soft">
      <span className="relative mt-2 flex size-2 shrink-0" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-stamp opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-stamp" />
      </span>
      <span>
        Since you opened this page, eight Nigerian banking groups have earned{' '}
        <span className="mono font-medium text-ink" aria-hidden>
          {formatNaira(bankFeesAfter(seconds), { whole: true })}
        </span>
        <span className="sr-only">about {formatNaira(bankFeesPerSecond(), { whole: true })} every second</span> in e-banking and card fees,
        at their 2026 pace of {BANK_FEES_2026.totalLabel} in nine months.{' '}
        <a
          href={BANK_FEES_2026.source.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-0.5 text-flag underline underline-offset-2"
        >
          Source
          <ExternalIcon />
        </a>
      </span>
    </p>
  );
}
