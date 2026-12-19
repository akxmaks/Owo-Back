import { useInView } from 'motion/react';
import { useRef } from 'react';
import { BANK_FEES_2026 } from '../../domain/facts.ts';
import { SOURCES } from '../../domain/rules/sources.ts';
import { CountUp } from '../../ui/CountUp.tsx';
import { ExternalIcon } from '../../ui/ExternalIcon.tsx';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { useSheet, vars } from '../../ui/useSheet.ts';

const WITHOUT = [
  'Download the statement',
  'Find every charge',
  'Open two CBN guides',
  'Match each date to a rule',
  'Work out the refund',
  'Write the letter',
];

const NUMBERS = [
  {
    value: 52_179,
    format: (value: number) => `₦${(value / 100).toFixed(2)}bn`,
    label: 'in e-banking and card fees, eight banking groups, nine months of 2026',
    url: BANK_FEES_2026.source.url,
  },
  {
    value: 30,
    format: (value: number) => `${value} days`,
    label: 'for your bank to settle a complaint about excess charges',
    url: SOURCES.complaints.url,
  },
  { value: 0, format: (value: number) => `${value} bytes`, label: 'of your statement sent to any server', url: null },
];

function Stop({ label, filled = false, at }: { label: string; filled?: boolean; at: number }) {
  return (
    <li className="flex items-center gap-3 lg:flex-col lg:items-start lg:gap-2">
      <span
        aria-hidden
        className={`pop size-3 shrink-0 border ${filled ? 'border-flag bg-flag' : 'border-line bg-paper'}`}
        style={vars({ '--at': `${at}ms`, '--d': '220ms' })}
      />
      <span className="arrive text-sm text-ink" style={vars({ '--at': `${at + 60}ms` })}>
        {label}
      </span>
    </li>
  );
}

export function ProblemSheet() {
  const numbers = useRef<HTMLDListElement>(null);
  const inView = useInView(numbers, { once: true, amount: 0.25 });
  const track = useRef<HTMLDivElement>(null);
  const trackClass = useSheet(track, 0.35);

  return (
    <section aria-labelledby="problem-title" className="scroll-mt-20">
      <SheetHeader label="The problem" sheet={2} total={6} />
      <h2 id="problem-title" className="mt-8 text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.12] tracking-[-0.02em]">
        The charges are in your statement.
        <br className="hidden sm:block" /> The rules are in a CBN PDF.
      </h2>
      <p className="mt-4 max-w-[64ch] leading-relaxed text-ink-soft">
        In December 2026 the Senate gave the CBN 60 days to audit two years of bank charges and order refunds. The rules changed twice in
        2026, and few people know which charge was allowed on which day.
      </p>

      <div ref={track} className={`mt-10 border-y border-line ${trackClass}`}>
        <div className="grid gap-5 border-b border-rule py-6 lg:grid-cols-[12rem_minmax(0,1fr)_13rem] lg:items-center lg:gap-8">
          <p className="label-mono text-ink-soft">Without Owo Back</p>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:gap-4">
            {WITHOUT.map((label, index) => (
              <Stop key={label} label={label} at={index * 140} />
            ))}
          </ol>
          <p className="fade" style={vars({ '--at': '900ms' })}>
            <span className="mono block text-[1.6rem] font-medium text-ink">6 steps</span>
            <span className="text-sm text-ink-soft">hours in Excel, two rule books</span>
          </p>
        </div>
        <div className="grid gap-5 py-6 lg:grid-cols-[12rem_minmax(0,1fr)_13rem] lg:items-center lg:gap-8">
          <p className="label-mono text-flag">With Owo Back</p>
          <div className="flex items-center gap-3">
            <Stop label="Your statement" filled at={1100} />
            <div className="relative flex-1">
              <span aria-hidden className="draw-x block h-px bg-flag" style={vars({ '--at': '1250ms', '--d': '700ms' })} />
              <span
                className="fade mono absolute left-1/2 top-1 -translate-x-1/2 whitespace-nowrap text-[0.72rem] text-flag"
                style={vars({ '--at': '1600ms' })}
              >
                one check
              </span>
            </div>
            <Stop label="Letter ready" filled at={1900} />
          </div>
          <p className="fade" style={vars({ '--at': '2050ms' })}>
            <span className="mono block text-[1.6rem] font-medium text-flag">1 upload</span>
            <span className="text-sm text-ink-soft">every charge, every rule, by date</span>
          </p>
        </div>
      </div>

      <dl ref={numbers} className="mt-10 grid gap-8 md:grid-cols-3">
        {NUMBERS.map((number) => (
          <div key={number.label} className="border-l border-line pl-5">
            <dt className="mono text-[clamp(1.9rem,3.4vw,2.5rem)] font-medium leading-none tracking-[-0.02em] text-ink">
              {inView ? <CountUp value={number.value} format={number.format} durationSeconds={1.3} /> : number.format(number.value)}
            </dt>
            <dd className="mt-3 max-w-[32ch] text-sm leading-relaxed text-ink-soft">
              {number.label}
              {number.url && (
                <>
                  {' '}
                  <a
                    href={number.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-flag underline underline-offset-2"
                  >
                    Source
                    <ExternalIcon />
                  </a>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
