import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { formatNaira, type Kobo } from '../../domain/money.ts';

interface OwedCounterProps {
  amount: Kobo;
  durationSeconds: number;
  settled: boolean;
  className?: string;
}

export function OwedCounter({ amount, durationSeconds, settled, className = '' }: OwedCounterProps) {
  const reduceMotion = useReducedMotion();
  const still = reduceMotion || settled;
  const [shown, setShown] = useState(still ? amount : 0);

  useEffect(() => {
    if (still) {
      setShown(amount);
      return;
    }
    const controls = animate(0, amount, {
      duration: durationSeconds,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (value) => setShown(Math.round(value)),
    });
    return () => controls.stop();
  }, [amount, durationSeconds, still]);

  return (
    <span className={`tabular ${className}`}>
      <span aria-hidden>{formatNaira(shown)}</span>
      {settled && <span className="sr-only">{formatNaira(amount)}</span>}
    </span>
  );
}
