import { useEffect, useState } from 'react';

const OPENED_AT = typeof performance === 'undefined' ? 0 : performance.now();

export function secondsSinceOpened(): number {
  return (performance.now() - OPENED_AT) / 1000;
}

export function useElapsedSeconds(intervalMs: number): number {
  const [seconds, setSeconds] = useState(secondsSinceOpened);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(secondsSinceOpened()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return seconds;
}
