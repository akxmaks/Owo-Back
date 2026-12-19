import { motion, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { useSheet, vars } from '../../ui/useSheet.ts';
import { MYTHS, type Myth, type MythAnswer } from './myths.ts';

interface MythCardProps {
  myth: Myth;
  number: number;
  guess: MythAnswer | undefined;
  onGuess: (answer: MythAnswer) => void;
}

const FACE = 'absolute inset-0 flex flex-col border p-5 [backface-visibility:hidden] [-webkit-backface-visibility:hidden]';

function MythCard({ myth, number, guess, onGuess }: MythCardProps) {
  const reduceMotion = useReducedMotion();
  const flipped = guess !== undefined;
  const right = guess === myth.answer;

  return (
    <li
      className="arrive relative h-[17.5rem] w-[82%] shrink-0 snap-center [perspective:1200px] sm:w-auto"
      style={vars({ '--i': number - 1, '--step': '80ms', '--d': '460ms' })}
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped && !reduceMotion ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      >
        <div aria-hidden={flipped} className={`${FACE} border-line bg-paper text-ink ${flipped && reduceMotion ? 'invisible' : ''}`}>
          <p className="label-mono text-ink-soft">
            Claim {String(number).padStart(2, '0')} / {String(MYTHS.length).padStart(2, '0')}
          </p>
          <p className="mt-3 text-[1.22rem] font-medium leading-snug tracking-[-0.01em]">{myth.claim}</p>
          <div className="mt-auto grid grid-cols-2 gap-2">
            {(['myth', 'fact'] as const).map((answer) => (
              <button
                key={answer}
                type="button"
                disabled={flipped}
                onClick={() => onGuess(answer)}
                className="min-h-11 rounded-[3px] font-semibold capitalize text-ink ring-1 ring-line transition-colors hover:bg-flag hover:text-paper hover:ring-flag"
              >
                {answer}
              </button>
            ))}
          </div>
        </div>

        <div
          aria-hidden={!flipped}
          className={`${FACE} border-flag bg-flag-wash/60 text-ink ${reduceMotion ? (flipped ? '' : 'invisible') : '[transform:rotateY(180deg)]'}`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className={`text-sm font-semibold ${right ? 'text-flag' : 'text-stamp'}`}>{right ? 'You got it' : 'Not quite'}</p>
            {flipped && (
              <Stamp
                label={myth.answer === 'myth' ? 'Myth' : 'Fact'}
                tone={myth.answer === 'myth' ? 'overcharge' : 'fact'}
                size="lg"
                rotate={-8}
                animate={!reduceMotion}
              />
            )}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{myth.claim}</p>
          <p className="mt-2 leading-snug font-semibold">{myth.explanation}</p>
          <a
            href={myth.source.url}
            target="_blank"
            rel="noreferrer"
            tabIndex={flipped ? 0 : -1}
            className="mono mt-auto pt-2 text-[0.72rem] leading-relaxed text-flag underline underline-offset-2"
          >
            {myth.source.document}
          </a>
        </div>
      </motion.div>
    </li>
  );
}

export function MythOrFact() {
  const [guesses, setGuesses] = useState<Record<number, MythAnswer>>({});
  const answered = Object.keys(guesses).length;
  const right = MYTHS.filter((myth, index) => guesses[index] === myth.answer).length;
  const done = answered === MYTHS.length;
  const cards = useRef<HTMLOListElement>(null);
  const cardsClass = useSheet(cards, 0.25);

  return (
    <section id="myths" aria-labelledby="myths-title" className="scroll-mt-20">
      <SheetHeader label="Myth or fact" sheet={6} total={6} />
      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id="myths-title" className="text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.12] tracking-[-0.02em]">
            Myth or fact?
          </h2>
          <p className="mt-2 max-w-[58ch] leading-relaxed text-ink-soft">
            What do you know about bank charges in Nigeria? Tap an answer. Each card shows the rule behind it.
          </p>
        </div>
        <p aria-live="polite" className="mono text-sm text-ink">
          {answered > 0 && (done ? `You got ${right} of ${MYTHS.length}.` : `${right} of ${answered} right`)}
          {answered > 0 && (
            <button type="button" onClick={() => setGuesses({})} className="ml-3 font-medium text-flag underline underline-offset-2">
              Start again
            </button>
          )}
        </p>
      </div>
      <ol
        ref={cards}
        className={`-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 ${cardsClass}`}
      >
        {MYTHS.map((myth, index) => (
          <MythCard
            key={myth.claim}
            myth={myth}
            number={index + 1}
            guess={guesses[index]}
            onGuess={(answer) => setGuesses((current) => ({ ...current, [index]: answer }))}
          />
        ))}
      </ol>
    </section>
  );
}
