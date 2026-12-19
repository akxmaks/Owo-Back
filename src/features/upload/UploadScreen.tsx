import { useEffect, useRef, useState } from 'react';
import { AlertChecker } from '../alerts/AlertChecker.tsx';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { TOUCH, useMediaQuery } from '../../ui/useMediaQuery.ts';
import { BigNumbers } from './BigNumbers.tsx';
import { FeeTicker } from './FeeTicker.tsx';
import { HeroStatement } from './HeroStatement.tsx';
import { MythOrFact } from './MythOrFact.tsx';
import { SAMPLES, type SampleId } from './samples.ts';
import { RuleBook } from './RuleBook.tsx';
import { UnlockForm, type LockedInfo } from './UnlockForm.tsx';
import { UploadFaq } from './UploadFaq.tsx';

interface UploadScreenProps {
  busy: boolean;
  error: string | null;
  offlineReady: boolean;
  locked: LockedInfo | null;
  onFile: (file: File) => void;
  onSample: (id?: SampleId) => void;
  onUnlock: (password: string) => void;
  onCancelUnlock: () => void;
}

const STEPS = [
  'Upload a statement from your bank app or email.',
  'Every charge is checked against the CBN rules in force on its date.',
  'Send the ready complaint letter and evidence to your bank.',
];

const ACCEPTED =
  '.pdf,.csv,.xlsx,.xls,.html,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel';

export function UploadScreen({ busy, error, offlineReady, locked, onFile, onSample, onUnlock, onCancelUnlock }: UploadScreenProps) {
  const input = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const touch = useMediaQuery(TOUCH);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (locked) return;
    let depth = 0;
    const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setDragging(true);
    };
    const over = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      const file = event.dataTransfer?.files[0];
      if (file) onFile(file);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [locked, onFile]);

  return (
    <div className="space-y-20">
      <section className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:gap-16">
        <div className="min-w-0">
          <h1 className="max-w-[13ch] text-[clamp(2.5rem,8.5vw,4.6rem)] font-extrabold leading-[0.98] tracking-[-0.03em] text-ink">
            Your bank may owe you money.
          </h1>
          <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-ink-soft">
            Upload your bank statement. Owo Back checks every charge against the CBN rules in force on that day and shows
            what you may have overpaid.
          </p>

          <div className="mt-8">
            <FeeTicker />
          </div>

          <Paper className="mt-8 p-3 sm:p-4">
            {locked ? (
              <UnlockForm locked={locked} busy={busy} onUnlock={onUnlock} onCancel={onCancelUnlock} />
            ) : (
              <div
                className={`flex flex-col items-start gap-5 rounded-lg border-2 border-dashed px-5 py-8 transition-colors sm:px-8 sm:py-10 ${
                  dragging ? 'border-flag bg-flag-wash' : 'border-rule'
                }`}
              >
                <div>
                  <p className="text-2xl font-bold leading-tight tracking-[-0.01em]">{touch ? 'Add your statement' : 'Drop your statement here'}</p>
                  <p className="mt-1 text-ink-soft">
                    {touch ? 'PDF, Excel or CSV from your bank app or email.' : 'Anywhere on this page. PDF, Excel or CSV from any Nigerian bank.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button ref={chooseButton} disabled={busy} onClick={() => input.current?.click()}>
                    {busy ? 'Reading statement…' : 'Choose statement'}
                  </Button>
                  <Button tone="quiet" disabled={busy} onClick={() => onSample('shop')}>
                    Try a sample statement
                  </Button>
                </div>
                <p className="-mt-1 text-sm leading-relaxed text-ink-soft">
                  More samples:{' '}
                  {(['student', 'trader'] as const).map((id, index) => (
                    <span key={id}>
                      {index > 0 && ' or '}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onSample(id)}
                        className="font-medium text-flag underline underline-offset-2 disabled:text-ink-soft"
                      >
                        {SAMPLES[id].label}
                      </button>
                    </span>
                  ))}
                </p>
                <input
                  ref={input}
                  type="file"
                  accept={ACCEPTED}
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onFile(file);
                    event.target.value = '';
                  }}
                />
                <a href="#alerts" className="-mt-1 text-sm font-medium text-flag underline underline-offset-2">
                  Only have a debit alert? Check it
                </a>
                <p className="text-sm text-ink-soft">
                  Your statement stays on this device. Nothing is uploaded.
                  {offlineReady && (
                    <span className="mt-1 flex items-center gap-1.5 font-medium text-flag">
                      <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
                        <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Works offline too. Try it in airplane mode.
                    </span>
                  )}
                </p>
              </div>
            )}
            {error && !locked && (
              <p role="alert" className="mx-2 mt-3 rounded-lg bg-stamp-wash px-4 py-3 text-sm font-medium text-stamp">
                {error}
              </p>
            )}
          </Paper>
        </div>

        <HeroStatement />
      </section>

      {dragging && (
        <div aria-hidden style={{ margin: 0 }} className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-field/30 p-6 backdrop-blur-[2px]">
          <div className="rounded-2xl border-2 border-dashed border-flag bg-paper px-10 py-8 text-center paper-shadow">
            <p className="text-2xl font-bold">Drop your statement</p>
            <p className="mt-1 text-ink-soft">PDF, Excel or CSV. It stays on this device.</p>
          </div>
        </div>
      )}

      <BigNumbers />

      <AlertChecker
        onCheckStatement={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.setTimeout(() => chooseButton.current?.focus({ preventScroll: true }), 450);
        }}
      />

      <section aria-label="How it works">
        <p className="max-w-[62ch] border-l-4 border-flag pl-4 leading-relaxed text-ink-soft">
          <strong className="font-semibold text-ink">In December 2026</strong> the Senate gave the CBN 60 days to audit two
          years of bank charges and order refunds. You can check your own charges today.
        </p>
        <ol className="mt-10 grid gap-5 sm:grid-cols-3 sm:gap-0">
          {STEPS.map((text, index) => (
            <li key={text} className="flex gap-3 sm:flex-col sm:gap-3 sm:border-l sm:border-rule sm:px-5 sm:first:border-l-0 sm:first:pl-0">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-flag text-xs font-bold text-paper">{index + 1}</span>
              <span className="leading-snug text-ink">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <MythOrFact />
      <RuleBook />
      <UploadFaq />
    </div>
  );
}
