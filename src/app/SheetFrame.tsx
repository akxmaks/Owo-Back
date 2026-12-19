import { useEffect, useRef, useState } from 'react';

const COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const ROWS = ['1', '2', '3', '4', '5', '6'];

interface Zone {
  column: number;
  row: number;
}

function Band({ labels, active, vertical, className }: { labels: string[]; active: number | null; vertical: boolean; className: string }) {
  return (
    <div className={`absolute flex ${vertical ? 'flex-col' : ''} ${className}`}>
      {labels.map((label, index) => (
        <span
          key={label}
          className={`mono flex flex-1 items-center justify-center text-[0.6rem] transition-colors duration-200 ${
            index > 0 ? (vertical ? 'border-t border-line/20' : 'border-l border-line/20') : ''
          } ${active === index ? 'font-medium text-flag' : 'text-ink-soft/55'}`}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

export function SheetFrame() {
  const frame = useRef<HTMLDivElement>(null);
  const [zone, setZone] = useState<Zone | null>(null);

  useEffect(() => {
    const node = frame.current;
    if (!node || !window.matchMedia('(pointer: fine)').matches) return;
    let pending = 0;
    let last = '';
    const move = (event: PointerEvent) => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        const box = node.getBoundingClientRect();
        if (box.width === 0) return;
        const x = Math.min(Math.max(event.clientX - box.left, 0), box.width);
        const y = Math.min(Math.max(event.clientY - box.top, 0), box.height);
        node.style.setProperty('--px', `${x}px`);
        node.style.setProperty('--py', `${y}px`);
        const column = Math.min(COLUMNS.length - 1, Math.floor((x / box.width) * COLUMNS.length));
        const row = Math.min(ROWS.length - 1, Math.floor((y / box.height) * ROWS.length));
        const key = `${column}-${row}`;
        if (key !== last) {
          last = key;
          setZone({ column, row });
        }
      });
    };
    const leave = () => {
      cancelAnimationFrame(pending);
      last = '';
      setZone(null);
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(pending);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  const tick = `absolute bg-flag transition-opacity duration-200 ${zone ? 'opacity-100' : 'opacity-0'}`;

  return (
    <div
      ref={frame}
      aria-hidden
      className="pointer-events-none fixed inset-x-3 bottom-3 top-[calc(4.25rem+env(safe-area-inset-top))] -z-10 hidden border border-line/25 xl:block"
    >
      <div className="absolute inset-[18px] border border-line/20" />
      <Band labels={COLUMNS} active={zone?.column ?? null} vertical={false} className="inset-x-[18px] top-0 h-[18px]" />
      <Band labels={COLUMNS} active={zone?.column ?? null} vertical={false} className="inset-x-[18px] bottom-0 h-[18px]" />
      <Band labels={ROWS} active={zone?.row ?? null} vertical className="inset-y-[18px] left-0 w-[18px]" />
      <Band labels={ROWS} active={zone?.row ?? null} vertical className="inset-y-[18px] right-0 w-[18px]" />
      <span className={`${tick} top-0 h-[18px] w-px`} style={{ left: 'var(--px, 0px)' }} />
      <span className={`${tick} bottom-0 h-[18px] w-px`} style={{ left: 'var(--px, 0px)' }} />
      <span className={`${tick} left-0 h-px w-[18px]`} style={{ top: 'var(--py, 0px)' }} />
      <span className={`${tick} right-0 h-px w-[18px]`} style={{ top: 'var(--py, 0px)' }} />
    </div>
  );
}
