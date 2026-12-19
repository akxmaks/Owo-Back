import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { PHONE, useMediaQuery } from './useMediaQuery.ts';

export interface ListboxOption {
  value: number | null;
  label: string;
  detail?: string;
  badge?: string;
}

type ListboxTone = 'picked' | 'missing' | 'optional';

interface ListboxProps {
  title: string;
  labelledBy: string;
  value: number | null;
  options: readonly ListboxOption[];
  tone: ListboxTone;
  onChange: (value: number | null) => void;
}

const TONE_CLASS: Record<ListboxTone, string> = {
  picked: 'border-flag/45 text-ink',
  missing: 'border-stamp text-stamp',
  optional: 'border-rule text-ink-soft',
};

function Check() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0">
      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Listbox({ title, labelledBy, value, options, tone, onChange }: ListboxProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const sheet = useMediaQuery(PHONE);
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const [active, setActive] = useState(selectedIndex);
  const selected = options.find((option) => option.value === value) ?? options[0]!;

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const onPointer = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    const overflow = document.body.style.overflow;
    if (sheet) document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.body.style.overflow = overflow;
    };
  }, [open, sheet]);

  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    setActive(selectedIndex);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  const choose = (index: number) => {
    onChange(options[index]!.value);
    close();
  };

  const onButtonKey = (event: KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      show();
    }
  };

  const onListKey = (event: KeyboardEvent) => {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]!);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(active);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const optionList = (
    <ul
      ref={list}
      role="listbox"
      tabIndex={-1}
      aria-labelledby={labelledBy}
      aria-activedescendant={`${id}-option-${active}`}
      onKeyDown={onListKey}
      className={sheet ? 'max-h-[62dvh] overflow-auto px-2 pb-2 outline-none' : 'max-h-80 overflow-auto p-1.5 outline-none'}
    >
      {options.map((option, index) => {
        const isSelected = option.value === value;
        return (
          <li
            key={option.value ?? 'none'}
            id={`${id}-option-${index}`}
            data-index={index}
            role="option"
            aria-selected={isSelected}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setActive(index)}
            onClick={() => choose(index)}
            className={`flex cursor-pointer items-start gap-3 rounded-[3px] px-3 ${sheet ? 'py-3.5' : 'py-2.5'} ${
              index === active ? 'bg-flag-wash' : ''
            }`}
          >
            <span className={isSelected ? 'text-flag' : 'invisible'}>
              <Check />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block truncate ${isSelected ? 'font-semibold text-flag' : 'font-medium text-ink'}`}>{option.label}</span>
              {option.detail && <span className="block truncate text-sm text-ink-soft">{option.detail}</span>}
            </span>
            {option.badge && (
              <span className="shrink-0 rounded-[2px] bg-flag px-2 py-0.5 text-[0.7rem] font-semibold text-paper">{option.badge}</span>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div ref={root} className="relative min-w-0">
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelledBy} ${id}-value`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onButtonKey}
        className={`flex min-h-12 w-full min-w-0 items-center gap-3 rounded-[3px] border bg-paper py-2.5 pl-3.5 pr-3 text-left transition-shadow hover:shadow-[0_0_0_4px_var(--color-flag-wash)] ${TONE_CLASS[tone]} ${open ? 'shadow-[0_0_0_4px_var(--color-flag-wash)]' : ''}`}
      >
        <span id={`${id}-value`} className="min-w-0 flex-1">
          <span className="block truncate font-medium">{selected.label}</span>
          {selected.detail && <span className="block truncate text-sm text-ink-soft">{selected.detail}</span>}
        </span>
        {selected.badge && tone === 'picked' && (
          <span className="hidden shrink-0 rounded-[2px] bg-flag-wash px-2 py-0.5 text-xs font-semibold text-flag sm:inline">
            {selected.badge}
          </span>
        )}
        <svg aria-hidden viewBox="0 0 16 16" className={`size-4 shrink-0 text-flag transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <AnimatePresence>
        {open && sheet && (
          <>
            <motion.div
              key="backdrop"
              aria-hidden
              onClick={close}
              className="fixed inset-0 z-40 bg-ink/45"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
            />
            <motion.div
              key="sheet"
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-paper pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-20px_40px_-20px_rgb(30_22_90/0.45)]"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%', transition: { duration: 0.18, ease: 'easeIn' } }}
              transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            >
              <div aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-rule" />
              <div className="flex items-center justify-between px-5 pb-2 pt-3">
                <p className="text-lg font-bold">{title}</p>
                <button type="button" onClick={close} className="min-h-10 rounded-[3px] px-3 text-sm font-semibold text-flag">
                  Done
                </button>
              </div>
              {optionList}
            </motion.div>
          </>
        )}
        {open && !sheet && (
          <motion.div
            key="popover"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute inset-x-0 top-full z-30 mt-2 origin-top rounded-[3px] border border-line bg-paper shadow-[0_18px_40px_-12px_rgb(30_22_90/0.35)]"
          >
            {optionList}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
