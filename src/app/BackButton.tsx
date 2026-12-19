interface BackButtonProps {
  label: string;
  onBack: () => void;
}

export function BackButton({ label, onBack }: BackButtonProps) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label={label}
      title={label}
      className="group inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-[3px] bg-flag text-paper transition-[background-color,transform] duration-150 hover:bg-flag-deep active:scale-[0.96] sm:w-auto sm:pl-3 sm:pr-4"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-5 transition-transform duration-150 group-hover:-translate-x-0.5">
        <path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
      </svg>
      <span className="hidden text-sm font-semibold sm:inline">Back</span>
    </button>
  );
}
