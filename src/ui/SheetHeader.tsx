import { useRef } from 'react';
import { useSheet, vars } from './useSheet.ts';

interface SheetHeaderProps {
  label: string;
  sheet?: number;
  total?: number;
}

export function SheetHeader({ label, sheet, total }: SheetHeaderProps) {
  const root = useRef<HTMLDivElement>(null);
  const sheetClass = useSheet(root, 0.6);

  return (
    <div ref={root} className={`flex items-center gap-4 text-ink-soft ${sheetClass}`}>
      <span className="label-mono arrive min-w-0 truncate">{label}</span>
      <span aria-hidden className="draw-x h-px flex-1 bg-line/70" style={vars({ '--d': '900ms', '--at': '120ms' })} />
      {sheet !== undefined && total !== undefined && (
        <span className="label-mono fade shrink-0" style={vars({ '--at': '760ms' })}>
          <span className="hidden sm:inline">Sheet </span>
          {sheet} / {total}
        </span>
      )}
    </div>
  );
}
