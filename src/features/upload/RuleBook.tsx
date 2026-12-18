import { SOURCES } from '../../domain/rules/sources.ts';
import { Paper } from '../../ui/Paper.tsx';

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
  return (
    <section aria-labelledby="rulebook-title">
      <h2 id="rulebook-title" className="text-[clamp(1.6rem,4vw,2.2rem)] font-extrabold leading-tight tracking-[-0.02em]">
        What Owo Back checks
      </h2>
      <p className="mt-2 max-w-[60ch] leading-relaxed text-ink-soft">
        Each charge is checked against the rule in force on the day it was taken. Every finding names the rule and links to
        the document.
      </p>
      <Paper className="mt-6">
        <dl>
          {RULES.map((entry) => (
            <div
              key={entry.title}
              className="grid gap-x-6 gap-y-1 border-b border-rule px-5 py-4 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-baseline sm:px-6"
            >
              <dt className="flex items-center gap-2 font-semibold">
                <span className={`size-2 shrink-0 rounded-full ${entry.review ? 'bg-query' : 'bg-flag'}`} aria-hidden />
                {entry.title}
              </dt>
              <dd className="leading-relaxed text-ink-soft">{entry.rule}</dd>
              <dd className="sm:text-right">
                {entry.url ? (
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-full bg-flag-wash px-2.5 py-1 text-xs font-semibold text-flag hover:bg-mint"
                  >
                    {entry.tag}
                  </a>
                ) : (
                  <span className="inline-flex rounded-full bg-paper-shade px-2.5 py-1 text-xs font-semibold text-ink-soft ring-1 ring-rule">
                    {entry.tag}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </Paper>
    </section>
  );
}
