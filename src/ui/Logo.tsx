interface LogoProps {
  tone?: 'ink' | 'paper';
  iconOnTiny?: boolean;
}

export function Logo({ tone = 'ink', iconOnTiny = false }: LogoProps) {
  return (
    <span className="flex items-center gap-2.5">
      <svg aria-hidden viewBox="0 0 64 64" className="size-7">
        <rect width="64" height="64" rx="4" fill="#4c22b8" />
        <path d="M20 18v28M44 18v28M20 18l24 28M12 28h40M12 36h40" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="square" fill="none" />
      </svg>
      <span
        className={`whitespace-nowrap text-[1.05rem] font-semibold tracking-[-0.01em] ${tone === 'ink' ? 'text-ink' : 'text-paper'} ${iconOnTiny ? 'max-[359px]:hidden' : ''}`}
      >
        Owo Back
      </span>
    </span>
  );
}
