export function ExternalIcon({ className = 'size-3' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className={`inline-block shrink-0 ${className}`}>
      <path d="M4 2.5h5.5V8M9.5 2.5L3 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
    </svg>
  );
}
