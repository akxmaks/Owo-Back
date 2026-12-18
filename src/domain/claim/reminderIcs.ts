import { addDays, type IsoDate } from '../dates.ts';
import { formatNaira, type Kobo } from '../money.ts';
import { CBN_COMPLAINTS_EMAIL, COMPLAINT_DAYS } from './complaintLetter.ts';

function compact(date: IsoDate): string {
  return date.replace(/-/g, '');
}

function escapeText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function reminderIcs(input: { sentOn: IsoDate; bankName: string; owedKobo: Kobo; stamp: string }): string {
  const due = addDays(input.sentOn, COMPLAINT_DAYS);
  const bank = input.bankName || 'your bank';
  const description = `If ${bank} has not refunded ${formatNaira(input.owedKobo)}, email ${CBN_COMPLAINTS_EMAIL} with your complaint letter, the bank's tracking number and the evidence file.`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Owo Back//Complaint reminder//EN',
    'BEGIN:VEVENT',
    `UID:owo-back-${compact(input.sentOn)}-${input.owedKobo}@owo-back`,
    `DTSTAMP:${input.stamp}`,
    `DTSTART;VALUE=DATE:${compact(due)}`,
    `DTEND;VALUE=DATE:${compact(addDays(due, 1))}`,
    `SUMMARY:${escapeText(`Escalate bank charges complaint to CBN`)}`,
    `DESCRIPTION:${escapeText(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT9H',
    `DESCRIPTION:${escapeText('Escalate bank charges complaint to CBN')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
