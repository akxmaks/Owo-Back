interface LogoProps {
  tone?: 'ink' | 'paper';
}

export function Logo({ tone = 'ink' }: LogoProps) {
  return (
    <span className="flex items-center gap-2.5">
      <svg aria-hidden viewBox="0 0 64 64" className="size-7">
        <rect width="64" height="64" rx="4" className="fill-flag" />
        <path d="M20 18v28M44 18v28M20 18l24 28M12 28h40M12 36h40" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="square" fill="none" />
      </svg>
      <span className={`text-[1.05rem] font-semibold tracking-[-0.01em] ${tone === 'ink' ? 'text-ink' : 'text-paper'}`}>Owo Back</span>
    </span>
  );
}
