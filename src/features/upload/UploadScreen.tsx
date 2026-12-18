import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { FeeTicker } from './FeeTicker.tsx';

interface LockedInfo {
  fileName: string;
  wrongPassword: boolean;
}

interface UploadScreenProps {
  busy: boolean;
  error: string | null;
  offlineReady: boolean;
  locked: LockedInfo | null;
  onFile: (file: File) => void;
  onSample: () => void;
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

function UnlockForm({ locked, busy, onUnlock, onCancel }: { locked: LockedInfo; busy: boolean; onUnlock: (password: string) => void; onCancel: () => void }) {
  const [password, setPassword] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (password !== '') onUnlock(password);
  };

  return (
    <form onSubmit={submit} className="px-3 py-5 sm:px-5 sm:py-6">
      <p className="text-2xl font-bold leading-tight tracking-[-0.01em]">This statement is locked</p>
      <p className="mt-2 max-w-[52ch] break-words leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">{locked.fileName}</span> needs a password. Banks usually send it with the
        statement, in the email or in the app. It is used only on this device.
      </p>
      <label htmlFor="statement-password" className="mt-6 block font-semibold">
        Password
      </label>
      <input
        id="statement-password"
        type="password"
        autoComplete="off"
        autoFocus
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        aria-invalid={locked.wrongPassword}
        aria-describedby={locked.wrongPassword ? 'statement-password-error' : undefined}
        className={`mt-2 w-full max-w-sm rounded-lg border bg-paper px-3 py-3 text-base ${locked.wrongPassword ? 'border-stamp' : 'border-rule'}`}
      />
      {locked.wrongPassword && (
        <p id="statement-password-error" role="alert" className="mt-2 text-sm font-medium text-stamp">
          That password did not work. Check it and try again.
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="submit" disabled={busy || password === ''}>
          {busy ? 'Opening…' : 'Open statement'}
        </Button>
        <Button tone="quiet" disabled={busy} onClick={onCancel}>
          Choose another file
        </Button>
      </div>
    </form>
  );
}

export function UploadScreen({ busy, error, offlineReady, locked, onFile, onSample, onUnlock, onCancelUnlock }: UploadScreenProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  return (
    <div>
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
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={drop}
            className={`flex flex-col items-start gap-5 rounded-lg border-2 border-dashed px-5 py-8 transition-colors sm:px-8 sm:py-10 ${
              dragging ? 'border-flag bg-flag-wash' : 'border-rule'
            }`}
          >
            <div>
              <p className="text-2xl font-bold leading-tight tracking-[-0.01em]">Drop your statement here</p>
              <p className="mt-1 text-ink-soft">PDF, Excel or CSV from any Nigerian bank.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button disabled={busy} onClick={() => input.current?.click()}>
                {busy ? 'Reading statement…' : 'Choose statement'}
              </Button>
              <Button tone="quiet" disabled={busy} onClick={onSample}>
                Try a sample statement
              </Button>
            </div>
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

      <p className="mt-10 max-w-[60ch] leading-relaxed text-ink-soft">
        <strong className="font-semibold text-ink">In December 2026</strong> the Senate gave the CBN 60 days to audit
        two years of bank charges and order refunds. You can check your own charges today.
      </p>

      <ol className="mt-10 grid gap-5 sm:grid-cols-3 sm:gap-0">
        {STEPS.map((text, index) => (
          <li key={text} className="flex gap-3 sm:flex-col sm:gap-3 sm:border-l sm:border-rule sm:px-5 sm:first:border-l-0 sm:first:pl-0">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-flag text-xs font-bold text-paper">{index + 1}</span>
            <span className="leading-snug text-ink">{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
