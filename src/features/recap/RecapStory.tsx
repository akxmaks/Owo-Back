import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Recap } from '../../domain/recap/buildRecap.ts';
import { Button } from '../../ui/Button.tsx';
import { recapSlides } from './recapSlides.ts';
import { RecapSlideView, TONE_CLASS } from './RecapSlideView.tsx';
import { useRecapImage } from './RecapShareImage.tsx';

const SLIDE_MS = 4500;

interface RecapStoryProps {
  recap: Recap;
  onClose: () => void;
  onClaim: () => void;
}

export function RecapStory({ recap, onClose, onClaim }: RecapStoryProps) {
  const slides = useMemo(() => recapSlides(recap), [recap]);
  const [index, setIndex] = useState(0);
  const closeButton = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const image = useRecapImage(recap);
  const slide = slides[index]!;
  const last = index === slides.length - 1;

  const next = useCallback(() => setIndex((current) => Math.min(current + 1, slides.length - 1)), [slides.length]);
  const previous = useCallback(() => setIndex((current) => Math.max(current - 1, 0)), []);

  useEffect(() => {
    if (last) return;
    const timer = window.setTimeout(next, SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [index, last, next]);

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') next();
      if (event.key === 'ArrowLeft') previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, previous, onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Your bank charges recap" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 sm:p-6">
      <div
        className={`@container relative h-dvh w-full overflow-hidden transition-colors duration-500 sm:aspect-[9/16] sm:h-[min(52rem,92dvh)] sm:w-auto sm:rounded-2xl ${TONE_CLASS[slide.tone]}`}
      >
        <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 px-[5cqw] pt-[5cqw]">
          <div className="flex flex-1 gap-1" aria-hidden>
            {slides.map((item, position) => (
              <span key={item.id} className="h-1 flex-1 overflow-hidden rounded-full bg-current/25">
                {position < index || (position === index && last) ? (
                  <span className="block h-full w-full bg-current" />
                ) : position === index ? (
                  <motion.span
                    key={`fill-${index}`}
                    className="block h-full bg-current"
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: SLIDE_MS / 1000, ease: 'linear' }}
                  />
                ) : null}
              </span>
            ))}
          </div>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Close recap"
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-current/10"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-6">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <button type="button" aria-label="Previous" onClick={previous} className="absolute inset-y-0 left-0 z-10 w-[30%] cursor-w-resize" />
        <button type="button" aria-label="Next" onClick={next} className="absolute inset-y-0 right-0 z-10 w-[70%] cursor-e-resize" />

        <p className="sr-only" aria-live="polite">
          {slide.kicker} {slide.value.kind === 'text' ? slide.value.text : ''} {slide.caption}
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            className="h-full"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -16 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <RecapSlideView slide={slide}>
              {slide.final && (
                <div className="relative z-20 mt-[8cqw] flex flex-wrap gap-3">
                  <Button onClick={onClaim}>Claim it back</Button>
                  <Button tone="quiet" disabled={image.busy} onClick={image.share}>
                    {image.busy ? 'Preparing…' : image.label}
                  </Button>
                </div>
              )}
            </RecapSlideView>
          </motion.div>
        </AnimatePresence>
      </div>
      {image.image}
    </div>
  );
}
