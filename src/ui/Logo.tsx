export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg aria-hidden viewBox="0 0 64 64" className="size-8">
        <rect width="64" height="64" rx="14" fill="#ffffff" />
        <path d="M20 22v20M44 22v20M20 22l24 20M14 29h36M14 35h36" className="stroke-field" strokeWidth="5" strokeLinecap="round" fill="none" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight text-paper">Owo Back</span>
    </span>
  );
}
