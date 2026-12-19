import { useRef } from 'react';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { useSheet, vars } from '../../ui/useSheet.ts';

const STEPS = [
  {
    label: '01 · Statement',
    title: 'Add your statement',
    text: 'From your bank app or email. PDF, Excel or CSV, password-protected PDFs too.',
    note: 'read on this device',
  },
  {
    label: '02 · Columns',
    title: 'Confirm the columns',
    text: 'Date, description, money out and money in are found for you. Fix any of them in one tap.',
    note: '1,696 rows in the sample',
  },
  {
    label: '03 · Check',
    title: 'See every charge checked',
    text: 'Each charge is compared with the CBN or tax rule in force on its date, with the section it breaks.',
    note: '215 of 584 flagged in the sample',
  },
  {
    label: '04 · Claim',
    title: 'Send the complaint',
    text: 'A letter, the evidence file and a 30-day reminder. Then the CBN address if the bank stalls.',
    note: 'letter · evidence · reminder',
  },
];

export function HowItWorks() {
  const steps = useRef<HTMLOListElement>(null);
  const stepsClass = useSheet(steps, 0.3);

  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-20">
      <SheetHeader label="How it works" sheet={3} total={6} />
      <h2 id="how-title" className="mt-8 max-w-[22ch] text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.12] tracking-[-0.02em]">
        From a statement to a complaint in four steps
      </h2>
      <p className="mt-4 max-w-[60ch] leading-relaxed text-ink-soft">
        Owo Back reads the statement and walks you through the rest. Nothing is written for one bank in particular.
      </p>
      <ol ref={steps} className={`mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6 ${stepsClass}`}>
        {STEPS.map((step, index) => (
          <li key={step.label} className="relative pt-4" style={vars({ '--i': index, '--step': '220ms' })}>
            <span aria-hidden className="draw-x absolute inset-x-0 top-0 h-px bg-line" style={vars({ '--d': '650ms' })} />
            <span
              aria-hidden
              className="draw-y absolute left-0 top-0 h-5 w-0.5 bg-flag"
              style={vars({ '--at': '420ms', '--d': '260ms' })}
            />
            <div className="arrive pl-3" style={vars({ '--at': '300ms' })}>
              <p className="label-mono text-ink-soft">{step.label}</p>
              <h3 className="mt-3 text-[1.05rem]">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.text}</p>
              <p className="mono mt-4 border-t border-rule pt-3 text-[0.74rem] text-flag">{step.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
