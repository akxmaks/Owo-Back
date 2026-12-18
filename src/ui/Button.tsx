import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Tone = 'primary' | 'quiet' | 'onField';

const TONES: Record<Tone, string> = {
  primary: 'bg-stamp text-paper hover:bg-[#a50d26] disabled:bg-ink-soft',
  quiet: 'bg-paper text-ink ring-1 ring-rule hover:ring-ink-soft',
  onField: 'bg-transparent text-paper ring-1 ring-mint/50 hover:ring-mint',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  children: ReactNode;
}

export function Button({ tone = 'primary', className = '', children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[0.95rem] font-semibold transition-colors disabled:cursor-not-allowed ${TONES[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
