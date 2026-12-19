const REDUCED = '(prefers-reduced-motion: reduce)';

export function thump(): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  if (window.matchMedia?.(REDUCED).matches) return;
  try {
    navigator.vibrate([16, 40, 24]);
  } catch {
    return;
  }
}
