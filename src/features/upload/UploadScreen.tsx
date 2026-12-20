import { useEffect, useRef, useState } from 'react';
import { AlertChecker } from '../alerts/AlertChecker.tsx';
import { Button } from '../../ui/Button.tsx';
import { LagosClock } from '../../ui/LagosClock.tsx';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { TOUCH, useMediaQuery } from '../../ui/useMediaQuery.ts';
import { FeeTicker } from './FeeTicker.tsx';
import { HeroFigure } from './HeroFigure.tsx';
import { FeeCalculator } from './FeeCalculator.tsx';
import { HeroCrosshair } from './HeroCrosshair.tsx';
import { HowItWorks } from './HowItWorks.tsx';
import { MythOrFact } from './MythOrFact.tsx';
import { ProblemSheet } from './ProblemSheet.tsx';
import { SAMPLES, type SampleId } from './samples.ts';
import { RuleBook } from './RuleBook.tsx';
import { RuleTimeline } from './RuleTimeline.tsx';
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
    <div className="space-y-24 sm:space-y-28">
      <section aria-labelledby="hero-title" className="relative pb-10">
        <div
          aria-hidden
          className="graph-paper absolute inset-y-0 -top-8 left-1/2 -z-10 w-screen -translate-x-1/2 border-b border-rule sm:-top-10"
        />
        <HeroCrosshair />
        <SheetHeader label="For every Nigerian bank account" sheet={1} total={8} aside={<LagosClock />} />
        <h1 id="hero-title" className="mt-8 text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.06] tracking-[-0.025em]">
          Your bank may owe you money.
          <br className="hidden sm:block" /> Check each charge against CBN rules.
        </h1>
        <div className="mt-6">
          <FeeTicker />
        </div>

        <div className="mt-10 flex flex-col gap-12 lg:mt-14 lg:gap-10">
          <div className="order-last lg:order-first">
            <HeroFigure />
          </div>

          <div className="lg:border-t lg:border-line lg:pt-8">
            {locked ? (
              <div className="max-w-xl border border-line bg-paper p-4 sm:p-5">
                <UnlockForm locked={locked} busy={busy} onUnlock={onUnlock} onCancel={onCancelUnlock} />
              </div>
            ) : (
              <div
                className={`flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between ${dragging ? 'outline outline-2 outline-offset-8 outline-flag' : ''}`}
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap gap-3">
                    <Button ref={chooseButton} data-choose-statement="" disabled={busy} onClick={() => input.current?.click()}>
                      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
                        <path
                          d="M8 11V3M4.5 6.5L8 3l3.5 3.5M3 13h10"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="square"
                        />
                      </svg>
                      {busy ? 'Reading statement…' : 'Choose statement'}
                    </Button>
                    <Button tone="quiet" disabled={busy} onClick={() => onSample('shop')}>
                      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
                        <path
                          d="M4 2.5h5.5L12 5v8.5H4z M9.5 2.5V5H12 M6 8h4M6 10.5h4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.3"
                        />
                      </svg>
                      Try a sample statement
                    </Button>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    More samples:{' '}
                    {(['student', 'trader'] as const).map((id, index) => (
                      <span key={id}>
                        {index > 0 && ' or '}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onSample(id)}
                          className="text-flag underline underline-offset-2 disabled:text-ink-soft"
                        >
                          {SAMPLES[id].label}
                        </button>
                      </span>
                    ))}
                    .{' '}
                    <a href="#alerts" className="text-flag underline underline-offset-2">
                      Only have a debit alert? Check it
                    </a>
                  </p>
                </div>
                <p className="max-w-[36ch] text-sm leading-relaxed text-ink-soft lg:text-right">
                  {touch
                    ? 'PDF, Excel or CSV from your bank app or email.'
                    : 'PDF, Excel or CSV. You can also drop the file anywhere on this page.'}{' '}
                  Your statement stays on this device. Nothing is uploaded.
                  {offlineReady && (
                    <span className="mt-1 flex items-center gap-1.5 text-flag lg:justify-end">
                      <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
                        <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
                      </svg>
                      Works offline too. Try it in airplane mode.
                    </span>
                  )}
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
              </div>
            )}
            {error && !locked && (
              <p role="alert" className="mt-4 max-w-xl border border-stamp/40 bg-stamp-wash px-4 py-3 text-sm font-medium text-stamp">
                {error}
              </p>
            )}
          </div>
        </div>
      </section>

      {dragging && (
        <div
          aria-hidden
          style={{ margin: 0 }}
          className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-ink/20 p-6 backdrop-blur-[2px]"
        >
          <div className="border border-dashed border-flag bg-paper px-10 py-8 text-center">
            <p className="label-mono text-flag">Drop to check</p>
            <p className="mt-2 text-2xl font-semibold">Drop your statement</p>
            <p className="mt-1 text-ink-soft">PDF, Excel or CSV. It stays on this device.</p>
          </div>
        </div>
      )}

      <ProblemSheet />
      <HowItWorks />
      <RuleBook />
      <RuleTimeline />
      <FeeCalculator />
      <AlertChecker
        onCheckStatement={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.setTimeout(() => chooseButton.current?.focus({ preventScroll: true }), 450);
        }}
      />
      <MythOrFact />
      <UploadFaq />
    </div>
  );
}
