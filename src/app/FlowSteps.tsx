import type { Step } from './useAuditFlow.ts';

const STEPS: readonly { step: Step; label: string }[] = [
  { step: 'upload', label: 'Statement' },
  { step: 'mapping', label: 'Columns' },
  { step: 'audit', label: 'Results' },
  { step: 'claim', label: 'Claim' },
];

function Tick() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FlowSteps({ current }: { current: Step }) {
  const currentIndex = STEPS.findIndex((item) => item.step === current);

  return (
    <nav aria-label="Progress">
      <ol className="flex items-center gap-2 sm:gap-3">
        {STEPS.map((item, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          return (
            <li
              key={item.step}
              className={`flex items-center gap-2 sm:gap-3 ${index < STEPS.length - 1 ? 'flex-1' : ''}`}
              aria-current={active ? 'step' : undefined}
            >
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full mono text-[0.72rem] font-medium ${
                  done
                    ? 'bg-flag text-paper'
                    : active
                      ? 'bg-flag text-paper ring-4 ring-flag-wash'
                      : 'bg-paper text-ink-soft ring-1 ring-rule'
                }`}
              >
                {done ? <Tick /> : index + 1}
              </span>
              <span className={`text-sm font-semibold ${active ? 'text-ink' : 'hidden text-ink-soft sm:inline'}`}>
                {item.label}
                {done && <span className="sr-only"> (done)</span>}
              </span>
              {index < STEPS.length - 1 && <span className={`h-px min-w-4 flex-1 ${done ? 'bg-flag' : 'bg-rule'}`} aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
