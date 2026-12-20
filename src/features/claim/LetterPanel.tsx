import { Paper } from '../../ui/Paper.tsx';
import { Stamp } from '../../ui/Stamp.tsx';

interface LetterPanelProps {
  letter: string;
  copied: boolean;
  ready: boolean;
  onCopy: () => void;
}

export function LetterPanel({ letter, copied, ready, onCopy }: LetterPanelProps) {
  return (
    <Paper className="relative flex max-h-[calc(100dvh-3rem)] flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-rule bg-paper-shade px-5 py-3">
        <p className="font-semibold">Your letter</p>
        <button
          type="button"
          onClick={onCopy}
          className="min-h-9 rounded-[3px] px-3 text-sm font-semibold text-flag ring-1 ring-flag/35 hover:bg-flag-wash"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {ready && (
        <div aria-hidden className="pointer-events-none absolute right-6 top-20 z-10">
          <Stamp label="Ready to send" tone="fact" size="lg" rotate={-9} />
        </div>
      )}
      <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap px-5 py-4 font-sans text-sm leading-relaxed text-ink">{letter}</pre>
    </Paper>
  );
}
