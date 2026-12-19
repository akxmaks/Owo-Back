import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { formatNaira, naira, type Kobo } from '../../domain/money.ts';
import { CountUp } from '../../ui/CountUp.tsx';
import { Stamp } from '../../ui/Stamp.tsx';

type Mark = 'overcharge' | 'query';

interface Row {
  date: string;
  narration: string;
  amount: string;
  mark?: Mark;
  note?: string;
  owed?: Kobo;
}

const ROWS: readonly Row[] = [
  { date: '02 May', narration: 'MOBILE TRF TO ADA', amount: '−₦3,000.00' },
  { date: '02 May', narration: 'NIP CHARGE', amount: '−₦10.00', mark: 'overcharge', note: 'Transfers up to ₦5,000 are free', owed: naira(10) },
  { date: '05 May', narration: 'TRF FROM CHIKA STORES', amount: '+₦85,000.00' },
  { date: '05 May', narration: 'STAMP DUTY', amount: '−₦50.00', mark: 'overcharge', note: 'The sender pays stamp duty, not you', owed: naira(50) },
  { date: '31 May', narration: 'DEBIT CARD MAINTENANCE', amount: '−₦50.00', mark: 'overcharge', note: 'Not allowed since 1 May 2026', owed: naira(50) },
  { date: '31 May', narration: 'SMS ALERT CHARGES', amount: '−₦96.00', mark: 'query', note: 'Cost of the SMS only: ask why' },
];

const FIRST_MS = 700;
const ROW_MS = 560;
const MARK_MS = 760;

export function HeroStatement() {
  const reduceMotion = useReducedMotion();
  const [checked, setChecked] = useState(reduceMotion ? ROWS.length : 0);
  const [round, setRound] = useState(0);
  const figure = useRef<HTMLElement>(null);
  const inView = useInView(figure, { once: true, amount: 0.4 });

  useEffect(() => {
    if (reduceMotion || !inView || checked >= ROWS.length) return;
    const previous = ROWS[checked - 1];
    const wait = checked === 0 ? FIRST_MS : previous?.mark ? MARK_MS : ROW_MS;
    const timer = window.setTimeout(() => setChecked((count) => count + 1), wait);
    return () => window.clearTimeout(timer);
  }, [checked, reduceMotion, inView]);

  const done = checked >= ROWS.length;
  const owed = ROWS.slice(0, checked).reduce((sum, row) => sum + (row.owed ?? 0), 0);

  return (
    <figure ref={figure} className="relative lg:pt-4" aria-label="Example: charges on a sample statement get stamped">
      <div className="relative overflow-hidden rounded-xl border border-rule bg-paper paper-shadow lg:rotate-[-1.5deg]">
        <div className="flex items-center justify-between gap-3 border-b border-rule px-5 py-3">
          <span className="text-sm font-semibold">Demo Bank statement</span>
          <span className="tabular flex items-center gap-2 text-xs font-semibold text-flag">
            {!done && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-flag motion-reduce:animate-none" />}
            {done ? `All ${ROWS.length} lines checked` : `${checked} / ${ROWS.length} checked`}
          </span>
        </div>
        <ol className="tabular text-sm">
          {ROWS.map((row, index) => {
            const isChecked = index < checked;
            const isCurrent = index === checked && !done && inView;
            const isStamped = isChecked && row.mark;
            return (
              <li
                key={`${round}-${row.narration}`}
                className={`relative flex min-h-12 items-center gap-3 border-b border-rule px-5 py-2.5 transition-colors duration-300 ${
                  isStamped && row.mark === 'overcharge' ? 'bg-stamp-wash/60' : isCurrent ? 'bg-flag-wash/70' : ''
                }`}
              >
                {isCurrent && !reduceMotion && (
                  <motion.span
                    aria-hidden
                    className="absolute inset-y-0 left-0 w-1 bg-flag"
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.25 }}
                  />
                )}
                <span className={`hidden w-12 shrink-0 self-start pt-px sm:inline ${isChecked || isCurrent ? 'text-ink-soft' : 'text-context'}`}>
                  {row.date}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate transition-colors duration-300 ${isChecked || isCurrent ? 'text-ink' : 'text-ink-soft'}`}>
                    {row.narration}
                  </span>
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
                {isStamped && (
                  <Stamp
                    label={row.mark === 'overcharge' ? 'Overcharged' : 'Query'}
                    tone={row.mark}
                    rotate={-5}
                    animate={!reduceMotion}
                    className="shrink-0"
                  />
                )}
                {isChecked && !row.mark && (
                  <motion.svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="size-4 shrink-0 text-flag"
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </motion.svg>
                )}
                <span className={`shrink-0 font-medium ${row.amount.startsWith('+') ? 'text-flag' : ''}`}>{row.amount}</span>
              </li>
            );
          })}
        </ol>
        <div className="flex items-end justify-between gap-4 bg-paper-shade px-5 py-4">
          <span className="flex flex-col gap-1">
            <span className="text-sm text-ink-soft">May be owed on this page</span>
            <AnimatePresence>
              {done && !reduceMotion && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => {
                    setRound((value) => value + 1);
                    setChecked(0);
                  }}
                  className="inline-flex items-center gap-1.5 self-start rounded-full text-xs font-semibold text-flag underline-offset-4 hover:underline"
                >
                  <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                    <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.5h2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Replay
                </motion.button>
              )}
            </AnimatePresence>
          </span>
          <CountUp
            value={owed}
            format={(value) => formatNaira(value)}
            durationSeconds={0.5}
            className={`text-2xl font-extrabold tracking-[-0.02em] transition-colors duration-300 ${owed > 0 ? 'text-stamp' : 'text-context'}`}
          />
        </div>
      </div>
    </figure>
  );
}
