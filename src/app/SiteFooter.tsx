import type { AuditReport } from '../domain/audit/finding.ts';
import { SOURCES } from '../domain/rules/sources.ts';
import { Logo } from '../ui/Logo.tsx';
import { VisitReceipt } from './VisitReceipt.tsx';

const LINKS: readonly { label: string; url: string }[] = [
  { label: 'Source code', url: 'https://github.com/akxmaks/Owo-Back' },
  { label: 'CBN Guide to Charges 2026', url: SOURCES.transfer2026.url },
  { label: 'CBN Guide to Charges 2020', url: SOURCES.transfer2020.url },
  { label: 'How to complain to the CBN', url: SOURCES.complaints.url },
];

interface SiteFooterProps {
  report: AuditReport | null;
}

export function SiteFooter({ report }: SiteFooterProps) {
  return (
    <footer className="@container mt-24 overflow-hidden border-t border-rule pt-10 text-sm leading-relaxed text-ink-soft">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)_auto] lg:gap-12">
        <VisitReceipt report={report} />
        <div className="max-w-[46ch]">
          <span className="inline-flex rounded-lg field-glow px-2.5 py-1.5">
            <Logo />
          </span>
          <p className="mt-3">
            Owo Back checks charges against public CBN rules and the Nigeria Tax Act. It is not legal or financial advice. Your
            statement is read in this browser and is never uploaded.
          </p>
        </div>
        <ul className="grid content-start gap-2 lg:text-right">
          {LINKS.map((link) => (
            <li key={link.label}>
              <a href={link.url} target="_blank" rel="noreferrer" className="font-medium text-flag underline-offset-4 hover:underline">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p
        aria-hidden
        className="wordmark-fill -mb-[0.17em] mt-14 select-none whitespace-nowrap text-center text-[21cqw] font-extrabold leading-[0.82] tracking-[-0.055em]"
      >
        Owo Back
      </p>
    </footer>
  );
}
