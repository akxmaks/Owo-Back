import { Paper } from '../../ui/Paper.tsx';

const QUESTIONS: readonly { question: string; answer: string }[] = [
  {
    question: 'Is my statement safe?',
    answer:
      'It never leaves your device. The site has no server and no database: your statement is read by your own browser. After the first visit it even works with no connection.',
  },
  {
    question: 'Which banks does it work with?',
    answer:
      'Any bank or fintech that gives you a PDF, Excel or CSV statement, including password-protected PDFs. If a column is read wrong, you pick the right one before the check.',
  },
  {
    question: 'Where do I get my statement?',
    answer:
      'In your bank app or internet banking, look for "account statement". Most banks send it by email as a PDF within minutes. Pick a few months: the longer the period, the more charges get checked.',
  },
  {
    question: 'Will my bank refund me?',
    answer:
      'Owo Back writes the complaint letter and the evidence. Under CBN rules, banks have 30 days to resolve complaints about excess charges. If they don’t, you can escalate to the CBN Consumer Protection Department.',
  },
  {
    question: 'Is this legal advice?',
    answer:
      'No. Owo Back compares your charges with published CBN rules and the Nigeria Tax Act, and shows the rule for every finding so you and your bank can check it.',
  },
];

export function UploadFaq() {
  return (
    <section aria-labelledby="faq-title">
      <h2 id="faq-title" className="text-[clamp(1.6rem,4vw,2.2rem)] font-extrabold leading-tight tracking-[-0.02em]">
        Questions
      </h2>
      <Paper className="mt-6">
        {QUESTIONS.map((item) => (
          <details key={item.question} className="group border-b border-rule last:border-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
              {item.question}
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-flag-wash text-flag transition-transform group-open:rotate-45" aria-hidden>
                <svg viewBox="0 0 16 16" className="size-3.5">
                  <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
            </summary>
            <p className="max-w-[64ch] px-5 pb-5 leading-relaxed text-ink-soft sm:px-6">{item.answer}</p>
          </details>
        ))}
      </Paper>
    </section>
  );
}
