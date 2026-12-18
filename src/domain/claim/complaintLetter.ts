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

function findingLine(item: Finding, index: number): string {
  const amount = item.severity === 'review' ? 'Please explain this charge.' : `Amount to refund: ${formatNaira(item.amountKobo)}.`;
  return `${index + 1}. ${formatLongDate(item.date)} — ${item.title}. ${item.explanation} ${amount}\n   Rule: ${item.source.document}, ${item.source.section}.`;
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
    'Details:',
    ...report.findings.map(findingLine),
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
