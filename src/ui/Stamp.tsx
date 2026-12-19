import { motion, useReducedMotion } from 'motion/react';
import { useEffect } from 'react';
import { thump } from './haptics.ts';

type StampTone = 'overcharge' | 'query' | 'fact';

const TONE_CLASS: Record<StampTone, string> = {
  overcharge: 'text-stamp',
  query: 'text-query',
  fact: 'text-flag',
};

const INK_TEXTURE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type='discrete' tableValues='1 1 1 0.35 1 1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

interface StampProps {
  label: string;
  tone?: StampTone;
  size?: 'sm' | 'lg' | 'fluid';
  rotate?: number;
  animate?: boolean;
  inkTexture?: boolean;
  haptic?: boolean;
  className?: string;
}

export function Stamp({
  label,
  tone = 'overcharge',
  size = 'sm',
  rotate = -7,
  animate = true,
  inkTexture = true,
  haptic = false,
  className = '',
}: StampProps) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!haptic || !animate) return;
    const timer = window.setTimeout(thump, 90);
    return () => window.clearTimeout(timer);
  }, [haptic, animate]);
  const sizing =
    size === 'lg'
      ? 'px-4 py-1.5 text-2xl border-[3px]'
      : size === 'fluid'
        ? 'px-[0.45em] py-[0.18em] border-[0.12em]'
        : 'px-2 py-0.5 text-[0.7rem] border-2';

  return (
    <motion.span
      aria-label={label}
      className={`inline-block select-none rounded-[4px] border-current narrow font-extrabold uppercase leading-none tracking-[0.06em] ${sizing} ${TONE_CLASS[tone]} ${className}`}
      style={inkTexture ? { rotate, WebkitMaskImage: INK_TEXTURE, maskImage: INK_TEXTURE, maskSize: '160px 160px' } : { rotate }}
      initial={animate && !reduceMotion ? { scale: 1.8, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 0.92 }}
      transition={{ type: 'spring', stiffness: 700, damping: 26, mass: 0.6 }}
    >
      {label}
    </motion.span>
  );
}
