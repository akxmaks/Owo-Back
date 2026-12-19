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
      className="group inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-full bg-flag text-paper shadow-[0_10px_24px_-12px_rgb(76_34_184/0.9)] transition-[background-color,transform,box-shadow] duration-150 hover:bg-flag-deep hover:shadow-[0_14px_28px_-12px_rgb(76_34_184/0.95)] active:scale-[0.94] sm:w-auto sm:pl-3.5 sm:pr-5"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-5 transition-transform duration-150 group-hover:-translate-x-0.5">
        <path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="hidden text-sm font-semibold sm:inline">Back</span>
    </button>
  );
}
