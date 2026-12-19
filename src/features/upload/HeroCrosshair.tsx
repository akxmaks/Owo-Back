import { useEffect, useRef } from 'react';

export function HeroCrosshair() {
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node || !window.matchMedia('(pointer: fine)').matches) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = node.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        const inside = x >= 0 && y >= 0 && x <= box.width && y <= box.height;
        node.dataset.on = String(inside);
        if (!inside) return;
        node.style.setProperty('--cx', `${x}px`);
        node.style.setProperty('--cy', `${y}px`);
        if (label.current) label.current.textContent = `${Math.round(x)} × ${Math.round(y)}`;
      });
    };
    const leave = () => {
      node.dataset.on = 'false';
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      data-on="false"
      className="pointer-events-none absolute inset-y-0 -top-8 left-1/2 -z-[5] hidden w-screen -translate-x-1/2 overflow-hidden opacity-0 transition-opacity duration-300 data-[on=true]:opacity-100 sm:-top-10 lg:block"
    >
      <span className="absolute inset-x-0 h-px bg-flag/20" style={{ top: 'var(--cy, -10px)' }} />
      <span className="absolute inset-y-0 w-px bg-flag/20" style={{ left: 'var(--cx, -10px)' }} />
      <span
        ref={label}
        className="mono absolute ml-2.5 mt-2 whitespace-nowrap bg-page/80 px-1 text-[0.62rem] text-flag"
        style={{ left: 'var(--cx, -100px)', top: 'var(--cy, -100px)' }}
      />
    </div>
  );
}
