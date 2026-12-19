interface SheetHeaderProps {
  label: string;
  sheet?: number;
  total?: number;
}

export function SheetHeader({ label, sheet, total }: SheetHeaderProps) {
  return (
    <div className="flex items-center gap-4 text-ink-soft">
      <span className="label-mono min-w-0 truncate">{label}</span>
      <span aria-hidden className="h-px flex-1 bg-line/70" />
      {sheet !== undefined && total !== undefined && (
        <span className="label-mono shrink-0">
          <span className="hidden sm:inline">Sheet </span>
          {sheet} / {total}
        </span>
      )}
    </div>
  );
}
