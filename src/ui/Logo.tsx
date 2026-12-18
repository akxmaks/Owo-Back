export function Logo({ onClick }: { onClick?: () => void }) {
  const content = (
    <>
      <svg aria-hidden viewBox="0 0 64 64" className="size-8">
        <rect width="64" height="64" rx="14" fill="#ffffff" />
        <path d="M20 22v20M44 22v20M20 22l24 20M14 29h36M14 35h36" stroke="#c8102e" strokeWidth="5" strokeLinecap="round" fill="none" />
      </svg>
      <span className="wide text-lg font-extrabold tracking-tight text-paper">Owo Back</span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-md">
      {content}
    </button>
  ) : (
    <span className="flex items-center gap-2.5">{content}</span>
  );
}
