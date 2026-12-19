import { useInView } from 'motion/react';
import { useRef } from 'react';
import { BANK_FEES_2026 } from '../../domain/facts.ts';
import { SOURCES } from '../../domain/rules/sources.ts';
import { CountUp } from '../../ui/CountUp.tsx';

interface BigNumber {
  value: number;
  format: (value: number) => string;
  label: string;
  url: string | null;
}

const NUMBERS: readonly BigNumber[] = [
  {
    value: 52_179,
    format: (value) => `₦${(value / 100).toFixed(2)}bn`,
    label: `in e-banking and card fees, eight banking groups, ${BANK_FEES_2026.period}`,
    url: BANK_FEES_2026.source.url,
  },
  {
    value: 30,
    format: (value) => `${value} days`,
    label: 'for your bank to settle a complaint about excess charges, then the CBN steps in',
    url: SOURCES.complaints.url,
  },
  {
    value: 0,
    format: (value) => `${value} bytes`,
    label: 'of your statement sent to any server. It is read on your device',
    url: null,
  },
];

export function BigNumbers() {
  const band = useRef<HTMLElement>(null);
  const inView = useInView(band, { once: true, amount: 0.25 });

  return (
    <section ref={band} aria-label="Numbers behind Owo Back" className="on-field relative overflow-hidden rounded-2xl field-glow px-6 py-10 text-paper sm:px-10 sm:py-12">
      <svg aria-hidden viewBox="0 0 64 64" className="pointer-events-none absolute -right-10 -top-12 size-72 opacity-[0.07]">
        <path d="M20 18v28M44 18v28M20 18l24 28M12 28h40M12 36h40" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" />
      </svg>
      <dl className="relative grid gap-9 lg:grid-cols-3 lg:gap-8">
        {NUMBERS.map((number) => (
          <div key={number.label} className="@container min-w-0">
            <dt className="tabular whitespace-nowrap text-[clamp(2rem,18cqw,3.6rem)] font-extrabold leading-none tracking-[-0.035em]">
              {inView ? <CountUp value={number.value} format={number.format} durationSeconds={1.4} /> : number.format(0)}
            </dt>
            <dd className="mt-3 max-w-[30ch] text-sm leading-relaxed text-mint">
              {number.label}
              {number.url && (
                <>
                  {' '}
                  <a href={number.url} target="_blank" rel="noreferrer" className="font-medium text-paper underline underline-offset-2">
                    Source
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
