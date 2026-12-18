import { useRef, useState, type DragEvent } from 'react';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';

interface UploadScreenProps {
  busy: boolean;
  error: string | null;
  onFile: (file: File) => void;
  onSample: () => void;
}

const STEPS = [
  'Upload a statement from your bank app or email.',
  'Every charge is checked against the CBN rules in force on its date.',
  'Send the ready complaint letter and evidence to your bank.',
];

export function UploadScreen({ busy, error, onFile, onSample }: UploadScreenProps) {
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

      <Paper className="mt-10 p-3 sm:p-4">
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
            accept=".pdf,.csv,.xlsx,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onFile(file);
              event.target.value = '';
            }}
          />
          <p className="text-sm text-ink-soft">Your statement stays on this device. Nothing is uploaded.</p>
        </div>
        {error && (
          <p role="alert" className="mx-2 mt-3 rounded-lg bg-stamp-wash px-4 py-3 text-sm font-medium text-stamp">
            {error}
          </p>
        )}
      </Paper>

      <p className="mt-10 max-w-[60ch] leading-relaxed text-ink-soft">
        <strong className="font-semibold text-ink">On 3 December 2026</strong> the Senate gave the CBN 60 days to
        audit two years of bank charges and order refunds. You can check your own charges today.
      </p>

      <ol className="mt-10 grid gap-5 sm:grid-cols-3">
        {STEPS.map((text, index) => (
          <li key={text} className="flex gap-3 text-ink-soft sm:flex-col sm:gap-2">
            <span className="text-3xl font-extrabold leading-none text-flag">{index + 1}</span>
            <span className="leading-snug">{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
