import { useRef } from 'react';
import { formatLongDate, todayIso } from '../../domain/dates.ts';
import { BANK_FEES_2026 } from '../../domain/facts.ts';
import { SOURCES } from '../../domain/rules/sources.ts';
import { ExternalIcon } from '../../ui/ExternalIcon.tsx';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { useSheet, vars } from '../../ui/useSheet.ts';

interface Moment {
  date: string;
  label: string;
  title: string;
  text: string;
  url: string;
}

const MOMENTS: readonly Moment[] = [
  {
    date: '2020-01-01',
    label: '1 Jan 2020',
    title: 'CBN Guide to Charges 2020',
    text: 'Transfers cost ₦10 below ₦5,000, ₦25 up to ₦50,000, ₦50 above. Email alerts are free.',
    url: SOURCES.transfer2020.url,
  },
  {
    date: '2025-12-31',
    label: 'Until 31 Dec 2025',
    title: 'The receiver pays the levy',
    text: '₦50 on money received, ₦10,000 and above, under the Finance Act 2020.',
    url: SOURCES.emtl.url,
  },
  {
    date: '2026-01-01',
    label: '1 Jan 2026',
    title: 'The sender pays stamp duty',
    text: '₦50 on transfers of ₦10,000 and above moves to the sender. Below that, nothing.',
    url: SOURCES.stampDuty.url,
  },
  {
    date: '2026-05-01',
    label: '1 May 2026',
    title: 'CBN Guide to Charges 2026',
    text: 'Transfers up to ₦5,000 become free, ₦10 up to ₦50,000. Card maintenance is scrapped.',
    url: SOURCES.transfer2026.url,
  },
  {
    date: '2026-12-01',
    label: 'Dec 2026',
    title: 'The Senate gives the CBN 60 days',
    text: `Audit two years of charges, ${BANK_FEES_2026.totalLabel} in nine months of 2026, and order refunds.`,
    url: BANK_FEES_2026.source.url,
  },
  {
    date: '2027-01-01',
    label: '2027',
    title: 'Current account maintenance ends',
    text: 'The 2026 guide lowers it to ₦0.50 per ₦1,000 of debits, then to zero from 2027.',
    url: SOURCES.camf2026.url,
  },
];

export function RuleTimeline() {
  const list = useRef<HTMLOListElement>(null);
  const listClass = useSheet(list, 0.25);
  const today = todayIso();
  const past = MOMENTS.filter((moment) => moment.date <= today).length;

  return (
    <section id="timeline" aria-labelledby="timeline-title" className="scroll-mt-20">
      <SheetHeader label="What changed" sheet={5} total={8} />
      <h2 id="timeline-title" className="mt-8 text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.12] tracking-[-0.02em]">
        The rules changed. Each charge gets the rule of its day.
      </h2>
      <p className="mt-2 max-w-[62ch] leading-relaxed text-ink-soft">These are the dates Owo Back uses when it checks a statement.</p>

      <ol ref={list} className={`relative mt-10 grid gap-x-6 gap-y-0 lg:grid-cols-6 ${listClass}`}>
        <span
          aria-hidden
          className="draw-x absolute left-0 right-0 top-[2.15rem] hidden h-px bg-line lg:block"
          style={vars({ '--d': '1100ms' })}
        />
        <span aria-hidden className="draw-y absolute bottom-0 left-[5px] top-2 w-px bg-line lg:hidden" style={vars({ '--d': '1100ms' })} />
        {past > 0 && past < MOMENTS.length && (
          <li
            aria-label={`Today, ${formatLongDate(today)}`}
            className="fade pointer-events-none absolute z-[1] hidden lg:block"
            style={{
              ...vars({ '--at': '1200ms' }),
              left: `calc(${past} * (100% + 1.5rem) / ${MOMENTS.length} - 0.75rem)`,
              top: 0,
              bottom: 0,
            }}
          >
            <span className="absolute inset-y-0 left-0 border-l border-dashed border-flag" />
            <span className="mono absolute right-1.5 top-[1.55rem] whitespace-nowrap bg-page px-1 text-[0.68rem] font-medium text-flag">
              Today
            </span>
          </li>
        )}
        {MOMENTS.map((moment, index) => {
          const done = moment.date <= today;
          return (
            <li key={moment.date} className="relative pb-8 pl-8 lg:pb-0 lg:pl-0" style={vars({ '--i': index, '--step': '150ms' })}>
              <p className={`arrive mono text-[0.74rem] lg:h-6 ${done ? 'text-ink' : 'text-flag'}`} style={vars({ '--at': '200ms' })}>
                {moment.label}
              </p>
              <span
                aria-hidden
                className={`pop absolute left-0 top-1 size-[11px] rounded-full border lg:static lg:mt-2 lg:block ${
                  done ? 'border-ink bg-ink' : 'border-flag bg-page'
                }`}
                style={vars({ '--at': '260ms', '--d': '260ms' })}
              />
              <div className="arrive mt-1 lg:mt-5" style={vars({ '--at': '320ms' })}>
                <h3 className="text-[1rem] leading-snug">{moment.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{moment.text}</p>
                <a
                  href={moment.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mono mt-2 inline-flex items-center gap-1 text-[0.72rem] text-flag hover:underline"
                >
                  Source
                  <ExternalIcon />
                </a>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
