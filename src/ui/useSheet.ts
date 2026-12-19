import { useInView } from 'motion/react';
import type { CSSProperties, RefObject } from 'react';

export function useSheet(target: RefObject<Element | null>, amount = 0.2): string {
  const inView = useInView(target, { once: true, amount });
  return inView ? 'sheet sheet-on' : 'sheet';
}

export function vars(values: Record<string, string | number>): CSSProperties {
  return values as CSSProperties;
}
