import type { AuditReport } from '../domain/audit/finding.ts';
import { SOURCES } from '../domain/rules/sources.ts';
import { ExternalIcon } from '../ui/ExternalIcon.tsx';
import { Logo } from '../ui/Logo.tsx';
import { VisitReceipt } from './VisitReceipt.tsx';

const RULE_LINKS: readonly { label: string; url: string }[] = [
  { label: 'CBN Guide to Charges 2026', url: SOURCES.transfer2026.url },
  { label: 'CBN Guide to Charges 2020', url: SOURCES.transfer2020.url },
  { label: 'Stamp duty, Nigeria Tax Act', url: SOURCES.stampDuty.url },
  { label: 'How to complain to the CBN', url: SOURCES.complaints.url },
];

const PROJECT_LINKS: readonly { label: string; url: string }[] = [
  { label: 'Source code', url: 'https://github.com/akxmaks/Owo-Back' },
  { label: 'Report an issue', url: 'https://github.com/akxmaks/Owo-Back/issues' },
];

function LinkList({ title, links }: { title: string; links: readonly { label: string; url: string }[] }) {
  return (
    <div>
      <p className="label-mono text-ink-soft">{title}</p>
      <ul className="mt-4 grid gap-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink hover:text-flag">
              {link.label}
              <ExternalIcon />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SiteFooterProps {
  report: AuditReport | null;
}

export function SiteFooter({ report }: SiteFooterProps) {
  return (
    <footer className="relative mt-28 pb-8 pt-12 text-sm leading-relaxed text-ink-soft">
      <div aria-hidden className="absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 border-t border-rule bg-paper-shade" />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,24rem)_auto_auto] lg:gap-12">
        <div className="max-w-[42ch]">
          <Logo />
          <p className="mt-4">
            Owo Back checks bank charges against public CBN rules and the Nigeria Tax Act. It is not legal or financial advice. Your
            statement is read in this browser and is never uploaded.
          </p>
        </div>
        <VisitReceipt report={report} />
        <LinkList title="Rules" links={RULE_LINKS} />
        <LinkList title="Project" links={PROJECT_LINKS} />
      </div>
      <div className="mono mt-12 flex flex-col gap-2 border-t border-line pt-5 text-[0.74rem] sm:flex-row sm:justify-between">
        <span>© 2026 Owo Back</span>
        <span>Built for Zura Hack: Beta Edition</span>
      </div>
    </footer>
  );
}
