import { useMemo, useState, type ReactNode } from 'react';
import type { AuditState } from '../../app/useAuditFlow.ts';
import { CBN_COMPLAINTS_EMAIL, COMPLAINT_DAYS, complaintLetter, complaintSubject } from '../../domain/claim/complaintLetter.ts';
import { evidenceCsv } from '../../domain/claim/evidenceCsv.ts';
import { reminderIcs } from '../../domain/claim/reminderIcs.ts';
import { todayIso } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';
import { ShareCard } from '../share/ShareCard.tsx';
import { downloadBlob, downloadText, mailtoLink } from './downloads.ts';

function Field({ label, value, onChange, placeholder, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; inputMode?: 'numeric' }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2.5 text-ink placeholder:text-ink-soft/60 focus:border-flag"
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
  const today = todayIso();
  const details = { fullName, bankName, accountNumber };
  const letter = useMemo(() => complaintLetter(audit.report, details, today), [audit.report, fullName, bankName, accountNumber, today]);
  const subject = complaintSubject(details);
  const bankSlug = (bankName || 'bank').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const downloadLetter = async () => {
    const { letterPdf } = await import('./letterPdf.ts');
    downloadBlob(letterPdf(letter), `owo-back-letter-${bankSlug}.pdf`);
  };

  const copyLetter = async () => {
    await navigator.clipboard.writeText(letter);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[clamp(2rem,7vw,3rem)] font-extrabold leading-none tracking-[-0.03em] text-ink">Claim it back</h1>
        <p className="mt-4 max-w-[56ch] leading-relaxed text-ink-soft">
          Your letter asks for {formatNaira(audit.report.owedKobo)} and cites the exact rule for every charge. Add your
          details, then follow the three steps.
        </p>
      </div>

      <StepSheet number={1} title="Send the letter and evidence to your bank">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Your full name" value={fullName} onChange={setFullName} placeholder="Ngozi Adeyemi" />
          <Field label="Bank name" value={bankName} onChange={setBankName} placeholder="Your bank" />
          <Field label="Account number" value={accountNumber} onChange={setAccountNumber} placeholder="0123456789" inputMode="numeric" />
        </div>
        <pre className="mt-5 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-paper-shade px-4 py-3 font-sans text-sm leading-relaxed text-ink ring-1 ring-rule">
          {letter}
        </pre>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={downloadLetter}>Download letter (PDF)</Button>
          <Button tone="quiet" onClick={() => downloadText(evidenceCsv(audit.report, audit.byId), `owo-back-evidence-${bankSlug}.csv`, 'text/csv')}>
            Download evidence (CSV)
          </Button>
          <Button tone="quiet" onClick={copyLetter}>
            {copied ? 'Letter copied' : 'Copy letter'}
          </Button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          Email both files to your bank’s complaints address or take them to your branch. Ask for a complaint tracking
          number. You will need it if you escalate.
        </p>
      </StepSheet>

      <StepSheet number={2} title={`Give the bank ${COMPLAINT_DAYS} days`}>
        <p className="leading-relaxed">
          CBN guidance gives banks {COMPLAINT_DAYS} days to resolve complaints about excess charges. Add a reminder so the
          date doesn’t slip.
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
          className="mt-4 inline-flex min-h-12 items-center rounded-full px-6 font-semibold text-ink ring-1 ring-rule hover:ring-ink-soft"
        >
          Write to {CBN_COMPLAINTS_EMAIL}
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
  );
}
