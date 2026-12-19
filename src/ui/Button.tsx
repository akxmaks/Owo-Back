import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

type Tone = 'primary' | 'quiet' | 'outline';

const TONES: Record<Tone, string> = {
  primary: 'bg-flag text-paper hover:bg-flag-deep disabled:bg-ink-soft/60',
  quiet: 'bg-paper text-flag ring-1 ring-flag/35 hover:bg-flag-wash hover:ring-flag',
  outline: 'bg-transparent text-ink ring-1 ring-ink-soft/40 hover:ring-ink',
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
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[0.95rem] font-semibold transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 ${TONES[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
