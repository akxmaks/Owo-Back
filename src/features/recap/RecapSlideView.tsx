import type { ReactNode } from 'react';
import { formatNaira } from '../../domain/money.ts';
import { CountUp } from '../../ui/CountUp.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import type { Slide, SlideTone, SlideValue } from './recapSlides.ts';

export const TONE_CLASS: Record<SlideTone, string> = {
  field: 'blueprint-field text-paper',
  ink: 'bg-ink text-paper',
  paper: 'bg-paper text-ink',
};

const BIG = 'block font-bold leading-[0.95] tracking-[-0.035em]';

function ValueView({ value, tone }: { value: SlideValue; tone: SlideTone }) {
  if (value.kind === 'money') {
    return (
      <CountUp
        value={value.kobo}
        format={(kobo) => formatNaira(kobo, { whole: true })}
        className={`${BIG} text-[18cqw] ${tone === 'paper' ? 'text-stamp' : ''}`}
      />
    );
  }
  if (value.kind === 'count') {
    return (
      <span className={BIG}>
        <CountUp value={value.count} format={(count) => count.toLocaleString('en-NG')} className="text-[24cqw]" />
        <span className="mt-[1cqw] block text-[9cqw] tracking-[-0.02em]">{value.unit}</span>
      </span>
    );
  }
  return <span className={`${BIG} text-[12.5cqw] [text-wrap:balance]`}>{value.text}</span>;
}

export function NairaMark({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={className}>
      <path d="M20 22v20M44 22v20M20 22l24 20M14 29h36M14 35h36" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function RecapSlideView({ slide, children }: { slide: Slide; children?: ReactNode }) {
  const stamped = slide.final && slide.value.kind === 'money';
  return (
    <div className="relative flex h-full flex-col justify-center px-[8cqw] pb-[max(10cqw,env(safe-area-inset-bottom))] pt-[22cqw]">
      {slide.tone !== 'paper' && (
        <NairaMark className="pointer-events-none absolute -right-[22cqw] -top-[6cqw] w-[100cqw] opacity-[0.07]" />
      )}
      <p className="relative text-[5cqw] font-semibold leading-snug opacity-80">{slide.kicker}</p>
      <div className="relative mt-[3cqw]">
        <ValueView value={slide.value} tone={slide.tone} />
      </div>
      {stamped && (
        <div className="relative mt-[5cqw] text-[6cqw]">
          <Stamp label="Overcharged" size="fluid" rotate={-8} />
        </div>
      )}
      <p className="relative mt-[5cqw] max-w-[30ch] text-[5cqw] leading-snug opacity-85">{slide.caption}</p>
      {children}
    </div>
  );
}
