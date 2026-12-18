import { SOURCES } from '../domain/rules/sources.ts';
import { Logo } from '../ui/Logo.tsx';

const LINKS: readonly { label: string; url: string }[] = [
  { label: 'Source code', url: 'https://github.com/akxmaks/Owo-Back' },
  { label: 'CBN Guide to Charges 2026', url: SOURCES.transfer2026.url },
  { label: 'CBN Guide to Charges 2020', url: SOURCES.transfer2020.url },
  { label: 'How to complain to the CBN', url: SOURCES.complaints.url },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule pt-8 text-sm leading-relaxed text-ink-soft">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-[46ch]">
          <span className="inline-flex rounded-lg field-glow px-2.5 py-1.5">
            <Logo />
          </span>
          <p className="mt-3">
            Owo Back checks charges against public CBN rules and the Nigeria Tax Act. It is not legal or financial advice. Your
            statement is read in this browser and is never uploaded.
          </p>
        </div>
        <ul className="grid gap-2 sm:text-right">
          {LINKS.map((link) => (
            <li key={link.label}>
              <a href={link.url} target="_blank" rel="noreferrer" className="font-medium text-flag underline-offset-4 hover:underline">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
