import { motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Stamp } from '../../ui/Stamp.tsx';

type Mark = 'overcharge' | 'query';

interface Row {
  date: string;
  narration: string;
  amount: string;
  mark?: Mark;
  note?: string;
}

const ROWS: readonly Row[] = [
  { date: '02 May', narration: 'MOBILE TRF TO ADA', amount: '−₦3,000.00' },
  { date: '02 May', narration: 'NIP CHARGE', amount: '−₦10.00', mark: 'overcharge', note: 'Transfers up to ₦5,000 are free' },
  { date: '05 May', narration: 'TRF FROM CHIKA STORES', amount: '+₦85,000.00' },
  { date: '05 May', narration: 'STAMP DUTY', amount: '−₦50.00', mark: 'overcharge', note: 'The sender pays stamp duty, not you' },
  { date: '31 May', narration: 'DEBIT CARD MAINTENANCE', amount: '−₦50.00', mark: 'overcharge', note: 'Not allowed since 1 May 2026' },
  { date: '31 May', narration: 'SMS ALERT CHARGES', amount: '−₦96.00', mark: 'query', note: 'Cost of the SMS only: ask why' },
];

const MARKED = ROWS.flatMap((row, index) => (row.mark ? [index] : []));
const STEP_MS = 650;

export function HeroStatement() {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion ? MARKED.length : 0);
  const figure = useRef<HTMLElement>(null);
  const inView = useInView(figure, { once: true, amount: 0.4 });

  useEffect(() => {
    if (reduceMotion || !inView || shown >= MARKED.length) return;
    const timer = window.setTimeout(() => setShown((count) => count + 1), shown === 0 ? 900 : STEP_MS);
    return () => window.clearTimeout(timer);
  }, [shown, reduceMotion, inView]);

  const stamped = new Set(MARKED.slice(0, shown));
  const done = shown >= MARKED.length;

  return (
    <figure ref={figure} className="relative lg:pt-4" aria-label="Example: charges on a sample statement get stamped">
      <div className="relative overflow-hidden rounded-xl border border-rule bg-paper paper-shadow lg:rotate-[-1.5deg]">
        <div className="flex items-center justify-between border-b border-rule px-5 py-3">
          <span className="text-sm font-semibold">Demo Bank statement</span>
          <span className="rounded-full bg-flag-wash px-2.5 py-0.5 text-xs font-semibold text-flag">Sample</span>
        </div>
        <ol className="tabular text-sm">
          {ROWS.map((row, index) => {
            const isStamped = stamped.has(index);
            return (
              <li
                key={row.narration}
                className={`flex min-h-12 items-center gap-3 border-b border-rule px-5 py-2.5 transition-colors duration-300 ${
                  isStamped && row.mark === 'overcharge' ? 'bg-stamp-wash/60' : ''
                }`}
              >
                <span className="hidden w-12 shrink-0 self-start pt-px text-ink-soft sm:inline">{row.date}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{row.narration}</span>
                  {row.note && isStamped && (
                    <motion.span
                      initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.2 }}
                      className={`mt-0.5 block text-xs leading-snug ${row.mark === 'query' ? 'text-query' : 'text-stamp'}`}
                    >
                      {row.note}
                    </motion.span>
                  )}
                </span>
                {isStamped && row.mark && (
                  <Stamp label={row.mark === 'overcharge' ? 'Overcharged' : 'Query'} tone={row.mark} rotate={-5} className="shrink-0" />
                )}
                <span className={`shrink-0 font-medium ${row.amount.startsWith('+') ? 'text-flag' : ''}`}>{row.amount}</span>
              </li>
            );
          })}
        </ol>
        <div className="flex items-end justify-between gap-4 bg-paper-shade px-5 py-4">
          <span className="text-sm text-ink-soft">May be owed on this page</span>
          <motion.span
            className="tabular text-2xl font-extrabold tracking-[-0.02em] text-stamp"
            initial={false}
            animate={{ opacity: done ? 1 : 0.25 }}
          >
            ₦110.00
          </motion.span>
        </div>
      </div>

    </figure>
  );
}
