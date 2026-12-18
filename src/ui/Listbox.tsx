import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

export interface ListboxOption {
  value: number | null;
  label: string;
  detail?: string;
  badge?: string;
}

type ListboxTone = 'picked' | 'missing' | 'optional';

interface ListboxProps {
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

export function Listbox({ labelledBy, value, options, tone, onChange }: ListboxProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [active, setActive] = useState(selectedIndex);
  const selected = options.find((option) => option.value === value) ?? options[0]!;

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const onPointer = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    setActive(selectedIndex);
    setOpen(true);
  };

  const choose = (index: number) => {
    onChange(options[index]!.value);
    setOpen(false);
    button.current?.focus();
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
      setOpen(false);
      button.current?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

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
        className={`flex w-full min-w-0 items-center gap-3 rounded-lg border bg-paper py-2.5 pl-3.5 pr-3 text-left transition-shadow hover:shadow-[0_0_0_4px_var(--color-flag-wash)] ${TONE_CLASS[tone]} ${open ? 'shadow-[0_0_0_4px_var(--color-flag-wash)]' : ''}`}
      >
        <span id={`${id}-value`} className="min-w-0 flex-1">
          <span className="block truncate font-medium">{selected.label}</span>
          {selected.detail && <span className="block truncate text-sm text-ink-soft">{selected.detail}</span>}
        </span>
        {selected.badge && tone === 'picked' && (
          <span className="hidden shrink-0 rounded-full bg-flag-wash px-2 py-0.5 text-xs font-semibold text-flag sm:inline">{selected.badge}</span>
        )}
        <svg aria-hidden viewBox="0 0 16 16" className={`size-4 shrink-0 text-flag transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={labelledBy}
            aria-activedescendant={`${id}-option-${active}`}
            onKeyDown={onListKey}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 origin-top overflow-auto rounded-xl border border-rule bg-paper p-1.5 shadow-[0_18px_40px_-12px_rgb(30_22_90/0.35)] outline-none"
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
                  onPointerEnter={() => setActive(index)}
                  onClick={() => choose(index)}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 ${index === active ? 'bg-flag-wash' : ''}`}
                >
                  <span className={`${isSelected ? 'text-flag' : 'invisible'}`}>
                    <Check />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate ${isSelected ? 'font-semibold text-flag' : 'font-medium text-ink'}`}>{option.label}</span>
                    {option.detail && <span className="block truncate text-sm text-ink-soft">{option.detail}</span>}
                  </span>
                  {option.badge && (
                    <span className="shrink-0 rounded-full bg-flag px-2 py-0.5 text-[0.7rem] font-semibold text-paper">{option.badge}</span>
                  )}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
