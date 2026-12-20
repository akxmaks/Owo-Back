import { useMemo, useState, type ReactNode } from 'react';
import type { AuditState } from '../../app/useAuditFlow.ts';
import { CBN_COMPLAINTS_EMAIL, COMPLAINT_DAYS, complaintLetter, complaintSubject } from '../../domain/claim/complaintLetter.ts';
import { evidenceCsv } from '../../domain/claim/evidenceCsv.ts';
import { reminderIcs } from '../../domain/claim/reminderIcs.ts';
import { todayIso } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { StickyBar } from '../../ui/StickyBar.tsx';
import { ShareCard } from '../share/ShareCard.tsx';
import { canShareFiles, downloadBlob, downloadText, mailtoLink, shareOrDownload } from './downloads.ts';
import { LetterPanel } from './LetterPanel.tsx';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  numeric?: boolean;
}

function Field({ label, value, onChange, placeholder, autoComplete, numeric = false }: FieldProps) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(numeric ? event.target.value.replace(/\D/g, '').slice(0, 10) : event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={numeric ? 'numeric' : 'text'}
        enterKeyHint={numeric ? 'done' : 'next'}
        className="mt-1 min-h-12 w-full rounded-[3px] border border-rule bg-paper px-3 text-ink placeholder:text-ink-soft/60 focus:border-flag"
      />
    </label>
  );
}

function StepSheet({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <Paper className="px-5 py-6 sm:px-8">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-flag text-sm font-bold text-paper">{number}</span>
        <h2 className="text-xl font-bold leading-tight tracking-[-0.01em]">{title}</h2>
      </div>
      <div className="mt-4">{children}</div>
    </Paper>
  );
}

export function ClaimScreen({ audit, onBack }: { audit: AuditState; onBack: () => void }) {
  const [fullName, setFullName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const today = todayIso();
  const details = { fullName, bankName, accountNumber };
  const letter = useMemo(() => complaintLetter(audit.report, details, today), [audit.report, fullName, bankName, accountNumber, today]);
  const subject = complaintSubject(details);
  const bankSlug = (bankName || 'bank').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const letterName = `owo-back-letter-${bankSlug}.pdf`;
  const sharable = canShareFiles('application/pdf');

  const letterBlob = async () => (await import('./letterPdf.ts')).letterPdf(letter);
  const downloadLetter = async () => {
    downloadBlob(await letterBlob(), letterName);
    setReady(true);
  };
  const shareLetter = async () => {
    await shareOrDownload(await letterBlob(), letterName, subject);
    setReady(true);
  };

  const copyLetter = async () => {
    await navigator.clipboard.writeText(letter);
    setCopied(true);
    setReady(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-start lg:gap-8">
      <div className="min-w-0 space-y-6">
        <div>
          <h1 className="text-[clamp(2rem,7vw,3rem)] font-semibold leading-none tracking-[-0.03em] text-ink">Claim it back</h1>
          <p className="mt-4 max-w-[56ch] leading-relaxed text-ink-soft">
            Your letter asks for {formatNaira(audit.report.owedKobo)} and cites the exact rule for every charge. Add your details, then
            follow the three steps.
          </p>
        </div>

        <StepSheet number={1} title="Send the letter and evidence to your bank">
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <Field label="Your full name" value={fullName} onChange={setFullName} placeholder="Ngozi Adeyemi" autoComplete="name" />
            <Field label="Bank name" value={bankName} onChange={setBankName} placeholder="Your bank" autoComplete="off" />
            <Field
              label="Account number"
              value={accountNumber}
              onChange={setAccountNumber}
              placeholder="0123456789"
              autoComplete="off"
              numeric
            />
          </div>

          <div className="mt-5 lg:hidden">
            <button
              type="button"
              aria-expanded={letterOpen}
              onClick={() => setLetterOpen((open) => !open)}
              className="flex min-h-12 w-full items-center justify-between rounded-[3px] bg-paper-shade px-4 font-semibold ring-1 ring-rule"
            >
              {letterOpen ? 'Hide the letter' : 'Preview the letter'}
              <svg aria-hidden viewBox="0 0 16 16" className={`size-4 text-flag transition-transform ${letterOpen ? 'rotate-180' : ''}`}>
                <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {letterOpen && (
              <pre className="mt-3 max-h-[60dvh] overflow-auto whitespace-pre-wrap rounded-[3px] bg-paper-shade px-4 py-3 font-sans text-sm leading-relaxed text-ink ring-1 ring-rule">
                {letter}
              </pre>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {sharable && <Button onClick={shareLetter}>Share letter</Button>}
            <Button tone={sharable ? 'quiet' : 'primary'} onClick={downloadLetter}>
              Download letter (PDF)
            </Button>
            <Button
              tone="quiet"
              onClick={() => downloadText(evidenceCsv(audit.report, audit.byId), `owo-back-evidence-${bankSlug}.csv`, 'text/csv')}
            >
              Download evidence (CSV)
            </Button>
            <Button tone="quiet" onClick={copyLetter}>
              {copied ? 'Letter copied' : 'Copy letter'}
            </Button>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            Email both files to your bank’s complaints address or take them to your branch. Ask for a complaint tracking number. You will
            need it if you escalate.
          </p>
          {ready && (
            <div className="mt-5 flex items-center gap-4 border-t border-rule pt-4" role="status">
              <Stamp label="Ready to send" tone="fact" rotate={-5} haptic className="shrink-0" />
              <p className="text-sm leading-relaxed text-ink-soft">Your letter is ready. Send it, then set the reminder in step 2.</p>
            </div>
          )}
        </StepSheet>

        <StepSheet number={2} title={`Give the bank ${COMPLAINT_DAYS} days`}>
          <p className="leading-relaxed">
            CBN guidance gives banks {COMPLAINT_DAYS} days to resolve complaints about excess charges. Add a reminder so the date doesn’t
            slip.
          </p>
          <div className="mt-4">
            <Button
              tone="quiet"
              onClick={() =>
                downloadText(
                  reminderIcs({ sentOn: today, bankName, owedKobo: audit.report.owedKobo, stamp: `${today.replace(/-/g, '')}T090000Z` }),
                  'owo-back-reminder.ics',
                  'text/calendar',
                )
              }
            >
              Add a reminder to my calendar
            </Button>
          </div>
        </StepSheet>

        <StepSheet number={3} title="Not resolved? Escalate to the CBN">
          <p className="leading-relaxed">
            Email the CBN Consumer Protection Department with your letter, the bank’s tracking number and the evidence file.
          </p>
          <a
            href={mailtoLink(CBN_COMPLAINTS_EMAIL, `Escalation: ${subject}`, letter)}
            className="mt-4 inline-flex min-h-12 max-w-full items-center rounded-[3px] px-6 font-semibold text-flag ring-1 ring-flag/35 hover:bg-flag-wash"
          >
            <span className="truncate">Write to {CBN_COMPLAINTS_EMAIL}</span>
          </a>
        </StepSheet>

        {audit.report.owedKobo > 0 && (
          <Paper className="px-5 py-6 sm:px-8">
            <h2 className="text-xl font-bold tracking-[-0.01em]">Tell your people</h2>
            <p className="mt-1 text-ink-soft">Most people never check. Share the number, not your statement.</p>
            <div className="mt-5">
              <ShareCard owedKobo={audit.report.owedKobo} />
            </div>
          </Paper>
        )}

        <Button tone="outline" onClick={onBack}>
          Back to results
        </Button>
      </div>

      <aside className="hidden min-w-0 lg:sticky lg:top-6 lg:block">
        <LetterPanel letter={letter} copied={copied} ready={ready} onCopy={copyLetter} />
      </aside>

      <StickyBar>
        <p className="min-w-0 flex-1 text-sm leading-tight">
          <span className="block font-semibold">Letter for {bankName.trim() || 'your bank'}</span>
          <span className="block text-ink-soft">asks for {formatNaira(audit.report.owedKobo)}</span>
        </p>
        <Button onClick={sharable ? shareLetter : downloadLetter}>{sharable ? 'Share letter' : 'Download PDF'}</Button>
      </StickyBar>
    </div>
  );
}
