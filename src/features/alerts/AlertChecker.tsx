import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';
import { formatLongDate, todayIso } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import { parseAlerts } from '../../parsing/alerts/parseAlerts.ts';
import { Button } from '../../ui/Button.tsx';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { judgeAlerts, type AlertJudgement, type AlertVerdict, type VerdictTone } from './judgeAlerts.ts';
import { ALERT_PLACEHOLDER, SAMPLE_ALERTS } from './sampleAlerts.ts';

interface AlertCheckerProps {
  onCheckStatement: () => void;
}

const TONE_CHIP: Record<VerdictTone, string> = {
  owed: 'bg-stamp-wash text-stamp',
  review: 'bg-query-wash text-query',
  fine: 'bg-flag-wash text-flag',
  unknown: 'bg-paper-shade text-ink-soft ring-1 ring-rule',
  context: 'bg-paper-shade text-ink-soft ring-1 ring-rule',
  unread: 'bg-stamp-wash text-stamp',
};

function VerdictRow({ verdict }: { verdict: AlertVerdict }) {
  const amountClass = verdict.tone === 'owed' && verdict.headline !== 'Counted above' ? 'text-stamp' : 'text-ink';
  return (
    <li className="px-5 py-4 sm:px-6">
      <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1">
        <p className="min-w-0 font-semibold leading-snug">
          <span className="mr-2 text-sm font-medium text-ink-soft">Alert {verdict.number}</span>
          {verdict.label}
        </p>
        {verdict.amountKobo > 0 && (
          <p className={`mono text-right text-[0.95rem] ${amountClass}`}>
            {verdict.isDebit ? '−' : '+'}
            {formatNaira(verdict.amountKobo)}
          </p>
        )}
        {verdict.narration && <p className="col-span-2 truncate text-sm text-ink-soft">{verdict.narration}</p>}
        {verdict.date && (
          <p className="col-span-2 text-sm text-ink-soft">
            {formatLongDate(verdict.date)}
            {!verdict.dateFound && ' (no date in the alert, checked with today’s rules)'}
          </p>
        )}
      </div>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-relaxed">
        <span className={`rounded-[2px] px-2 py-0.5 text-xs font-semibold ${TONE_CHIP[verdict.tone]}`}>{verdict.headline}</span>
        <span>{verdict.detail}</span>
      </p>
      {verdict.source && (
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          <a href={verdict.source.url} target="_blank" rel="noreferrer" className="font-medium text-flag underline underline-offset-2">
            {verdict.source.document}
          </a>
          , {verdict.source.section}
        </p>
      )}
    </li>
  );
}

function Summary({ judgement }: { judgement: AlertJudgement }) {
  const owes = judgement.owedKobo > 0;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule px-5 py-5 sm:px-6">
      <div>
        <p className="text-sm font-medium text-ink-soft">{owes ? 'Your bank may owe you' : 'In these alerts'}</p>
        <p className={`mono text-[2.2rem] font-medium leading-none tracking-[-0.02em] ${owes ? 'text-stamp' : 'text-ink'}`}>
          {owes ? formatNaira(judgement.owedKobo) : 'Nothing wrong'}
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          {owes
            ? `${judgement.owedCount} ${judgement.owedCount === 1 ? 'charge breaks' : 'charges break'} a CBN or tax rule.`
            : 'No charge here breaks a rule Owo Back checks.'}
          {judgement.reviewKobo > 0 && ` Plus ${formatNaira(judgement.reviewKobo)} in SMS charges worth asking about.`}
        </p>
      </div>
      {owes && <Stamp label="Overcharged" size="lg" rotate={-8} haptic />}
    </div>
  );
}

export function AlertChecker({ onCheckStatement }: AlertCheckerProps) {
  const [text, setText] = useState('');
  const [judgement, setJudgement] = useState<AlertJudgement | null>(null);
  const [checkedText, setCheckedText] = useState('');
  const results = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const check = (value: string) => {
    const alerts = parseAlerts(value, todayIso());
    setJudgement(judgeAlerts(alerts));
    setCheckedText(value);
    window.requestAnimationFrame(() => {
      const box = results.current?.getBoundingClientRect();
      if (box && (box.top > window.innerHeight * 0.75 || box.top < 0)) {
        results.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  };

  const stale = judgement !== null && text !== checkedText;

  return (
    <section id="alerts" aria-labelledby="alerts-title" className="scroll-mt-20">
      <SheetHeader label="Debit alerts" sheet={7} total={8} />
      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-20">
          <h2 id="alerts-title" className="text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.12] tracking-[-0.02em]">
            Only have a debit alert?
          </h2>
          <p className="mt-2 max-w-[58ch] leading-relaxed text-ink-soft">
            Paste one or more SMS or email alerts from your bank. Each charge is checked against the rule of its day, right here. Add the
            alert for the transfer too, so the fee can be checked against the amount sent.
          </p>
          <div className="mt-6 border border-line bg-paper p-3 sm:p-4">
            <label htmlFor="alert-text" className="sr-only">
              Bank alerts
            </label>
            <textarea
              id="alert-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={ALERT_PLACEHOLDER}
              rows={7}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="mono block w-full resize-y border border-rule bg-paper-shade px-4 py-3 text-[0.85rem] leading-relaxed text-ink placeholder:text-context focus:border-flag focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-3">
              <Button disabled={text.trim() === ''} onClick={() => check(text)}>
                Check alerts
              </Button>
              <Button
                tone="quiet"
                onClick={() => {
                  setText(SAMPLE_ALERTS);
                  check(SAMPLE_ALERTS);
                }}
              >
                Try sample alerts
              </Button>
              {text !== '' && (
                <Button
                  tone="outline"
                  onClick={() => {
                    setText('');
                    setJudgement(null);
                    setCheckedText('');
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
            <p className="mx-1 mt-3 text-sm text-ink-soft">The alerts are read on this device. Nothing is sent anywhere.</p>
          </div>
        </div>

        <div ref={results} className="min-w-0 scroll-mt-6">
          <AnimatePresence mode="wait">
            {judgement ? (
              <motion.div
                key={checkedText}
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: stale ? 0.55 : 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <div aria-live="polite" className="border border-line bg-paper">
                  <div className="flex items-center justify-between gap-3 border-b border-rule bg-paper-shade px-5 py-2.5 sm:px-6">
                    <span className="label-mono text-ink-soft">Owo Back · alert check</span>
                    <span className="mono text-[0.72rem] text-ink-soft">
                      {judgement.verdicts.length} {judgement.verdicts.length === 1 ? 'alert' : 'alerts'}
                    </span>
                  </div>
                  <Summary judgement={judgement} />
                  <ol className="divide-y divide-rule">
                    {judgement.verdicts.map((verdict) => (
                      <VerdictRow key={verdict.number} verdict={verdict} />
                    ))}
                  </ol>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-paper-shade px-5 py-4 sm:px-6">
                    <p className="text-sm text-ink-soft">Check a whole year of charges and get the complaint letter.</p>
                    <Button tone="quiet" onClick={onCheckStatement}>
                      Check a statement
                    </Button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={false} exit={{ opacity: 0 }} className="hidden lg:block">
                <div className="border border-dashed border-line px-6 py-10 text-ink-soft">
                  <p className="font-semibold text-ink">Each alert gets a verdict</p>
                  <p className="mt-1 text-sm leading-relaxed">
                    Charges that break a rule are stamped, with the CBN section they break. Paste alerts on the left or try the sample.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
