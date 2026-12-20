import { useEffect, useMemo, useRef, useState } from 'react';

export interface Command {
  id: string;
  label: string;
  group: string;
  keywords?: string;
  run: () => void;
}

export const OPEN_PALETTE_EVENT = 'owo:open-palette';

export function openPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}

export function isMac(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

function typingIn(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function CommandPalette({ commands }: { commands: readonly Command[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const show = () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setQuery('');
      setActive(0);
      setOpen(true);
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (open) setOpen(false);
        else show();
      } else if (event.key === '/' && !open && !typingIn(event.target)) {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, show);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, show);
    };
  }, [open]);

  useEffect(() => {
    if (open) input.current?.focus();
    else returnFocus.current?.focus({ preventScroll: true });
  }, [open]);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return commands.filter((command) => {
      const text = `${command.label} ${command.group} ${command.keywords ?? ''}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [commands, query]);

  if (!open) return null;

  const run = (command: Command | undefined) => {
    if (!command) return;
    setOpen(false);
    window.setTimeout(command.run, 30);
  };

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-field-deep/30 px-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Commands"
        className="w-full max-w-lg border border-line bg-paper shadow-[10px_10px_0_rgb(76_34_184/0.14)]"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-ink-soft">
            <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
          </svg>
          <input
            ref={input}
            value={query}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `palette-${results[active].id}` : undefined}
            placeholder="Go to a section or run an action"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActive((index) => Math.min(results.length - 1, index + 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                run(results[active]);
              } else if (event.key === 'Escape') {
                event.preventDefault();
                setOpen(false);
              }
            }}
            className="h-12 min-w-0 flex-1 bg-transparent text-[0.98rem] text-ink placeholder:text-context focus:outline-none"
          />
          <kbd className="mono shrink-0 border border-rule px-1.5 py-0.5 text-[0.65rem] text-ink-soft">Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto py-2">
          {results.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-soft">Nothing matches “{query}”.</li>}
          {results.map((command, index) => {
            const header = command.group !== lastGroup;
            lastGroup = command.group;
            return (
              <li key={command.id} role="presentation">
                {header && <p className="label-mono px-4 pb-1 pt-3 text-[0.62rem] text-ink-soft first:pt-1">{command.group}</p>}
                <button
                  id={`palette-${command.id}`}
                  type="button"
                  role="option"
                  aria-selected={index === active}
                  onMouseMove={() => setActive(index)}
                  onClick={() => run(command)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[0.95rem] ${
                    index === active ? 'bg-flag text-paper' : 'text-ink'
                  }`}
                >
                  {command.label}
                  {index === active && (
                    <span aria-hidden className="mono text-[0.7rem] opacity-80">
                      Enter
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mono flex justify-between border-t border-rule px-4 py-2 text-[0.65rem] text-ink-soft">
          <span>↑ ↓ move · Enter run</span>
          <span>{isMac() ? '⌘K' : 'Ctrl K'} or / to open</span>
        </div>
      </div>
    </div>
  );
}
