import { useCallback, useEffect, useState } from 'react';

const KEY = 'owo-back-night';
const DAY_BAR = '#261c66';
const NIGHT_BAR = '#120e2b';

export const TOGGLE_NIGHT_EVENT = 'owo:toggle-night';

function stored(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function apply(night: boolean) {
  document.documentElement.classList.toggle('night', night);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? NIGHT_BAR : DAY_BAR);
  try {
    window.localStorage.setItem(KEY, night ? '1' : '0');
  } catch {
    return;
  }
}

function reveal(x: number, y: number, change: () => void) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || typeof document.startViewTransition !== 'function') {
    change();
    return;
  }
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(change);
  void transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  });
}

export function useNight() {
  const [night, setNight] = useState(() => document.documentElement.classList.contains('night'));

  const toggle = useCallback((x = window.innerWidth - 40, y = 28) => {
    const next = !document.documentElement.classList.contains('night');
    reveal(x, y, () => {
      apply(next);
      setNight(next);
    });
  }, []);

  useEffect(() => {
    if (stored() !== night) apply(night);
    const onToggle = () => toggle();
    window.addEventListener(TOGGLE_NIGHT_EVENT, onToggle);
    return () => window.removeEventListener(TOGGLE_NIGHT_EVENT, onToggle);
  }, [night, toggle]);

  return { night, toggle };
}

export function NightToggle({
  night,
  onToggle,
  compact = false,
}: {
  night: boolean;
  onToggle: (x: number, y: number) => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        onToggle(box.left + box.width / 2, box.top + box.height / 2);
      }}
      aria-pressed={night}
      aria-label="Night drawing"
      title={night ? 'Day drawing' : 'Night drawing'}
      className={`mr-2 size-9 shrink-0 items-center justify-center ${compact ? 'hidden sm:inline-flex' : 'inline-flex'} rounded-[3px] border border-rule text-ink-soft transition-colors hover:border-line hover:text-ink`}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
        {night ? (
          <g fill="none" stroke="currentColor" strokeWidth="1.4">
            <circle cx="8" cy="8" r="3" />
            <path
              d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"
              strokeLinecap="square"
            />
          </g>
        ) : (
          <path d="M13 10.2A5.5 5.5 0 0 1 5.8 3a5.5 5.5 0 1 0 7.2 7.2z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        )}
      </svg>
    </button>
  );
}
