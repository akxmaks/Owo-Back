import { useEffect, useRef, useState } from 'react';
import { bankFeesAfter } from '../domain/facts.ts';
import { formatNaira } from '../domain/money.ts';

export function ScrollRuler() {
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const node = bar.current;
        if (!node) return;
        const range = document.documentElement.scrollHeight - window.innerHeight;
        const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
        node.style.transform = `scaleX(${progress})`;
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return <span ref={bar} aria-hidden className="absolute -bottom-px left-0 h-[2px] w-full origin-left scale-x-0 bg-flag" />;
}

export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(',');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        setActive(key.split(',').find((id) => visible.get(id)) ?? null);
      },
      { rootMargin: '-35% 0px -60% 0px' },
    );
    const ids = key === '' ? [] : key.split(',');
    const observed = new Set<string>();
    let tries = 0;
    let timer = 0;
    const attach = () => {
      for (const id of ids) {
        const node = document.getElementById(id);
        if (node && !observed.has(id)) {
          observed.add(id);
          observer.observe(node);
        }
      }
      if (observed.size < ids.length && tries < 20) {
        tries += 1;
        timer = window.setTimeout(attach, 250);
      }
    };
    attach();
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [key]);

  return active;
}

export function BackToTop() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight * 1.6);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <button
      type="button"
      aria-label="Back to the top"
      tabIndex={shown ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0 })}
      className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-30 flex size-11 flex-col items-center justify-center gap-0.5 rounded-[3px] border border-line bg-paper text-ink transition-[opacity,translate] duration-300 hover:bg-flag hover:text-paper ${
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
        <path d="M8 13V3.5M3.5 8L8 3.5 12.5 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
      </svg>
      <span className="mono text-[0.55rem] uppercase leading-none tracking-[0.1em]">Top</span>
    </button>
  );
}

export function useAwayTitle() {
  useEffect(() => {
    let timer = 0;
    let original = document.title;
    const onChange = () => {
      window.clearInterval(timer);
      if (document.visibilityState === 'hidden') {
        original = document.title;
        const leftAt = Date.now();
        const show = () => {
          const fees = bankFeesAfter((Date.now() - leftAt) / 1000);
          document.title = `${formatNaira(fees, { whole: true })} in bank fees since you left · Owo Back`;
        };
        show();
        timer = window.setInterval(show, 1000);
      } else {
        document.title = original;
      }
    };
    document.addEventListener('visibilitychange', onChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onChange);
      document.title = original;
    };
  }, []);
}
