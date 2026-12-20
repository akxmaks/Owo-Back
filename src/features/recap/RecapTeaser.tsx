import type { Recap } from '../../domain/recap/buildRecap.ts';
import { recapTitle } from './recapSlides.ts';
import { NairaMark } from './RecapSlideView.tsx';

export function RecapTeaser({ recap, onPlay }: { recap: Recap; onPlay: () => void }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className="keep-day @container group relative flex h-full w-full flex-col items-start overflow-hidden rounded-[3px] blueprint-field px-6 py-6 text-left text-paper sm:px-8"
    >
      <NairaMark className="pointer-events-none absolute -right-16 -top-10 w-72 text-paper opacity-[0.08] transition-transform duration-500 group-hover:-rotate-6" />
      <span className="relative block text-sm font-medium text-mint">A 30-second story from your statement</span>
      <span className="relative mt-1 block text-2xl font-semibold leading-tight tracking-[-0.01em]">{recapTitle(recap)}</span>
      <span className="relative mb-5 mt-2 block max-w-[46ch] leading-relaxed text-mint">
        How often your bank charged you, your most expensive month, and what you can claim back.
      </span>
      <span className="relative mt-auto inline-flex min-h-11 items-center gap-2 rounded-[3px] bg-paper px-5 font-semibold text-field transition-colors group-hover:bg-mint">
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
        </svg>
        Play your recap
      </span>
    </button>
  );
}
