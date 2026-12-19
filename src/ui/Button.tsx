import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

type Tone = 'primary' | 'quiet' | 'outline';

const TONES: Record<Tone, string> = {
  primary: 'bg-flag text-paper hover:bg-flag-deep disabled:bg-ink-soft/55',
  quiet: 'bg-paper text-ink ring-1 ring-line hover:bg-flag-wash disabled:text-ink-soft disabled:ring-rule',
  outline: 'bg-transparent text-ink ring-1 ring-rule hover:ring-line',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

export function Button({ tone = 'primary', className = '', children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[3px] px-5 text-[0.95rem] font-semibold transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${TONES[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
