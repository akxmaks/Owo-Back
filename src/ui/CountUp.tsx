import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

interface CountUpProps {
  value: number;
  format: (value: number) => string;
  durationSeconds?: number;
  className?: string;
}

export function CountUp({ value, format, durationSeconds = 1.1, className = '' }: CountUpProps) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, {
      duration: durationSeconds,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (current) => setShown(Math.round(current)),
    });
    return () => controls.stop();
  }, [value, durationSeconds, reduceMotion]);

  return (
    <span className={`tabular ${className}`}>
      <span aria-hidden>{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
