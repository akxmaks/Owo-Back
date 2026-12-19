import { useRef, type PointerEvent } from 'react';

const HOLD_MS = 220;
const SWIPE_PX = 48;

interface Gesture {
  x: number;
  y: number;
  timer: number;
  held: boolean;
}

interface StoryGestureHandlers {
  onPrevious: () => void;
  onNext: () => void;
  onHold: (held: boolean) => void;
}

export function useStoryGestures({ onPrevious, onNext, onHold }: StoryGestureHandlers) {
  const gesture = useRef<Gesture | null>(null);
  const skipClick = useRef(false);

  const end = (event: PointerEvent, cancelled: boolean) => {
    const current = gesture.current;
    gesture.current = null;
    if (!current) return;
    window.clearTimeout(current.timer);
    if (current.held) onHold(false);
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    const swiped = !cancelled && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy);
    if (swiped) (dx < 0 ? onNext : onPrevious)();
    skipClick.current = swiped || current.held;
  };

  return {
    onPointerDown: (event: PointerEvent) => {
      const timer = window.setTimeout(() => {
        if (gesture.current) {
          gesture.current.held = true;
          onHold(true);
        }
      }, HOLD_MS);
      gesture.current = { x: event.clientX, y: event.clientY, timer, held: false };
    },
    onPointerUp: (event: PointerEvent) => end(event, false),
    onPointerCancel: (event: PointerEvent) => end(event, true),
    tap: (action: () => void) => () => {
      if (skipClick.current) {
        skipClick.current = false;
        return;
      }
      action();
    },
  };
}
