import { formatNaira, naira, type Kobo } from '../../domain/money.ts';

const LOW = 100;
const DECADES = 4;
const STEPS = 1000;
const MARKS = [
  { value: 5_000, label: '5k' },
  { value: 10_000, label: '10k' },
  { value: 50_000, label: '50k' },
];
const DECADE_TICKS = [100, 1_000, 10_000, 100_000, 1_000_000];

function position(value: number): number {
  const clamped = Math.min(LOW * 10 ** DECADES, Math.max(LOW, value));
  return (Math.log10(clamped / LOW) / DECADES) * STEPS;
}

function valueAt(step: number): number {
  const raw = LOW * 10 ** ((step / STEPS) * DECADES);
  const unit = raw < 1_000 ? 10 : raw < 10_000 ? 100 : raw < 100_000 ? 1_000 : 5_000;
  return Math.round(raw / unit) * unit;
}

function percent(value: number): string {
  return `${(position(value) / STEPS) * 100}%`;
}

export function AmountRuler({ amount, onPick }: { amount: Kobo | null; onPick: (value: number) => void }) {
  const value = amount === null ? 0 : amount / 100;
  const band = value <= 5_000 ? 0 : value <= 50_000 ? 1 : 2;
  const edges = [LOW, 5_000, 50_000, LOW * 10 ** DECADES];

  return (
    <div className="mt-4">
      <div className="relative mx-2 h-5" aria-hidden>
        {amount !== null && (
          <span
            className="absolute inset-y-0 bg-flag-wash transition-[left,width] duration-300"
            style={{ left: percent(edges[band]!), width: `calc(${percent(edges[band + 1]!)} - ${percent(edges[band]!)})` }}
          />
        )}
        {DECADE_TICKS.map((tick) => (
          <span key={tick} className="absolute bottom-0 h-2 w-px bg-context" style={{ left: percent(tick) }} />
        ))}
        {MARKS.map((mark) => (
          <span key={mark.value} className="absolute bottom-0 h-full w-px bg-flag" style={{ left: percent(mark.value) }}>
            <span className="mono absolute -top-0.5 left-1 text-[0.6rem] leading-none text-flag">{mark.label}</span>
          </span>
        ))}
        <span className="absolute inset-x-0 bottom-0 h-px bg-line" />
      </div>
      <input
        type="range"
        min={0}
        max={STEPS}
        step={1}
        value={Math.round(position(value || LOW))}
        aria-label="Slide the amount"
        aria-valuetext={amount === null ? 'No amount' : formatNaira(naira(value), { whole: true })}
        onChange={(event) => onPick(valueAt(Number(event.target.value)))}
        className="block h-6 w-full cursor-ew-resize accent-flag"
      />
      <div className="mono mx-2 flex justify-between text-[0.6rem] text-ink-soft" aria-hidden>
        <span>₦100</span>
        <span>₦1,000,000</span>
      </div>
    </div>
  );
}
