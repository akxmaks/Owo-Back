import { useRef } from 'react';
import { SOURCES } from '../../domain/rules/sources.ts';
import { ExternalIcon } from '../../ui/ExternalIcon.tsx';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { useSheet, vars } from '../../ui/useSheet.ts';

interface RuleEntry {
  title: string;
  rule: string;
  tag: string;
  url: string | null;
  review?: boolean;
}

const RULES: readonly RuleEntry[] = [
  {
    title: 'Transfer fees',
    rule: 'Free up to ₦5,000, ₦10 up to ₦50,000 and ₦50 above, from 1 May 2026. Before that ₦10, ₦25 or ₦50.',
    tag: 'CBN 2026 §7.2.2',
    url: SOURCES.transfer2026.url,
  },
  {
    title: 'Stamp duty',
    rule: '₦50 on transfers of ₦10,000 and above, paid by the sender, from 1 January 2026.',
    tag: 'Nigeria Tax Act 2025',
    url: SOURCES.stampDuty.url,
  },
  {
    title: 'Card maintenance',
    rule: 'Not allowed on naira cards from 1 May 2026. Before that, never on current accounts.',
    tag: 'CBN 2026 §8.2.2',
    url: SOURCES.card2026.url,
  },
  {
    title: 'Account maintenance',
    rule: 'Current accounts only: at most ₦0.50 per ₦1,000 paid to others from May 2026, ₦1 before. Never on savings.',
    tag: 'CBN 2026 §3.1',
    url: SOURCES.camf2026.url,
  },
  { title: 'Email alerts', rule: 'Always free.', tag: 'CBN 2026 §10.14.2', url: SOURCES.email2026.url },
  {
    title: 'SMS alerts',
    rule: 'Only the cost of the SMS. We ask your bank to explain the amount instead of claiming it.',
    tag: 'CBN 2026 §10.14.1',
    url: SOURCES.sms2026.url,
    review: true,
  },
  { title: 'Duplicate charges', rule: 'The same fee taken twice for one transaction.', tag: 'Duplicate debit', url: null },
  { title: 'Refunds already made', rule: 'Charges your bank reversed are left out of the claim.', tag: 'Built in', url: null },
];

export function RuleBook() {
  const table = useRef<HTMLDivElement>(null);
  const tableClass = useSheet(table, 0.15);

  return (
    <section id="rules" aria-labelledby="rulebook-title" className="scroll-mt-20">
      <SheetHeader label="What it checks" sheet={4} total={8} />
      <h2 id="rulebook-title" className="mt-8 max-w-[22ch] text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.12] tracking-[-0.02em]">
        Every charge, checked against the rule of its day
      </h2>
      <p className="mt-4 max-w-[62ch] leading-relaxed text-ink-soft">
        The CBN Guide to Charges changed on 1 May 2026 and stamp duty moved to the sender on 1 January 2026. Every finding names the rule
        and links to the document.
      </p>
      <div ref={table} className={`mt-10 border-t border-line ${tableClass}`}>
        <div className="label-mono hidden grid-cols-[13rem_minmax(0,1fr)_12rem] gap-6 border-b border-rule py-3 text-ink-soft sm:grid">
          <span>Charge</span>
          <span>Rule</span>
          <span className="text-right">Source</span>
        </div>
        <dl>
          {RULES.map((entry, index) => (
            <div
              key={entry.title}
              className="arrive grid gap-x-6 gap-y-1 border-b border-rule py-4 sm:grid-cols-[13rem_minmax(0,1fr)_12rem] sm:items-baseline"
              style={vars({ '--i': index, '--step': '75ms', '--at': '150ms' })}
            >
              <dt className="flex items-center gap-2.5 font-medium">
                <span
                  aria-hidden
                  className={`pop size-2 shrink-0 ${entry.review ? 'bg-query' : 'bg-flag'}`}
                  style={vars({ '--i': index, '--step': '75ms', '--at': '330ms', '--d': '240ms' })}
                />
                {entry.title}
              </dt>
              <dd className="leading-relaxed text-ink-soft">{entry.rule}</dd>
              <dd className="sm:text-right">
                {entry.url ? (
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mono inline-flex items-center gap-1 text-[0.78rem] text-flag underline underline-offset-2"
                  >
                    {entry.tag}
                    <ExternalIcon />
                  </a>
                ) : (
                  <span className="mono text-[0.78rem] text-ink-soft">{entry.tag}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
