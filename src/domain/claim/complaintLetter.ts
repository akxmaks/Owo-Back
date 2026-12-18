import type { AuditReport, Finding } from '../audit/finding.ts';
import { addDays, formatLongDate, type IsoDate } from '../dates.ts';
import { formatNaira } from '../money.ts';

export interface ClaimantDetails {
  fullName: string;
  bankName: string;
  accountNumber: string;
}

export const COMPLAINT_DAYS = 30;
export const CBN_COMPLAINTS_EMAIL = 'cpd@cbn.gov.ng';

export function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\D/g, '');
  if (digits.length >= 4) return `******${digits.slice(-4)}`;
  return accountNumber.trim() || '[account number]';
}

interface LetterGroup {
  title: string;
  severity: Finding['severity'];
  findings: Finding[];
}

function groupForLetter(findings: readonly Finding[]): LetterGroup[] {
  const groups = new Map<string, LetterGroup>();
  for (const item of findings) {
    const key = `${item.severity}|${item.title}|${item.source.section}`;
    const group = groups.get(key) ?? { title: item.title, severity: item.severity, findings: [] };
    group.findings.push(item);
    groups.set(key, group);
  }
  const total = (group: LetterGroup) => group.findings.reduce((sum, item) => sum + item.amountKobo, 0);
  return [...groups.values()].sort(
    (a, b) => Number(a.severity === 'review') - Number(b.severity === 'review') || total(b) - total(a),
  );
}

function groupLines(group: LetterGroup, index: number): string {
  const first = group.findings[0]!;
  const last = group.findings[group.findings.length - 1]!;
  const count = group.findings.length;
  const when = count === 1 ? formatLongDate(first.date) : `${count} charges between ${formatLongDate(first.date)} and ${formatLongDate(last.date)}`;
  const amount =
    group.severity === 'review'
      ? 'Please explain how these charges were calculated.'
      : `Amount to refund: ${formatNaira(group.findings.reduce((total, item) => total + item.amountKobo, 0))}.`;
  const example = count === 1 ? first.explanation : `For example: ${first.explanation}`;
  return `${index + 1}. ${group.title} — ${when}. ${example} ${amount}\n   Rule: ${first.source.document}, ${first.source.section}.`;
}

export function complaintSubject(details: ClaimantDetails): string {
  return `Refund of charges not allowed by the CBN Guide to Charges — account ${maskAccountNumber(details.accountNumber)}`;
}

export function complaintLetter(report: AuditReport, details: ClaimantDetails, today: IsoDate): string {
  const refundable = new Set(report.findings.filter((item) => item.severity !== 'review').map((item) => item.primaryId));
  const review = report.findings.filter((item) => item.severity === 'review');
  const deadline = formatLongDate(addDays(today, COMPLAINT_DAYS));

  const requests = [
    `Refund ${formatNaira(report.owedKobo)} to my account.`,
    ...(review.length > 0 ? ['Explain in writing how the charges listed for review were calculated.'] : []),
    'Give me a complaint tracking number.',
  ];

  return [
    formatLongDate(today),
    '',
    'The Complaints Unit',
    details.bankName || '[Bank name]',
    '',
    `Subject: ${complaintSubject(details)}`,
    '',
    'Dear Sir/Madam,',
    '',
    `I have reviewed my statement for ${formatLongDate(report.period.from)} to ${formatLongDate(report.period.to)}. Some charges do not match the CBN Guide to Charges or the stamp duty rules in force on the dates they were made.`,
    '',
    `Charges concerned: ${refundable.size}, totalling ${formatNaira(report.owedKobo)}.`,
    ...(review.length > 0 ? [`Charges to explain: ${review.length}.`] : []),
    '',
    'Details (every charge is listed in the attached evidence file):',
    ...groupForLetter(report.findings).map(groupLines),
    ...(report.unmatchedRefundKobo > 0
      ? [
          '',
          `The statement also shows refunds of ${formatNaira(report.unmatchedRefundKobo)} for charges. If any of them cover the charges above, please deduct them from the refund.`,
        ]
      : []),
    '',
    'I request that you:',
    ...requests.map((line, index) => `${index + 1}. ${line}`),
    '',
    `CBN guidance gives banks ${COMPLAINT_DAYS} days to resolve complaints about excess charges. If this is not resolved by ${deadline}, I will escalate it to the CBN Consumer Protection Department (${CBN_COMPLAINTS_EMAIL}).`,
    '',
    'Attached: the list of transactions concerned.',
    '',
    'Yours faithfully,',
    details.fullName || '[Your name]',
  ].join('\n');
}
