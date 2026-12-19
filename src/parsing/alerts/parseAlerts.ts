import type { IsoDate } from '../../domain/dates.ts';
import { naira, type Kobo } from '../../domain/money.ts';
import type { Transaction } from '../../domain/transaction.ts';
import { parseDate } from '../values.ts';

export interface ParsedAlert {
  number: number;
  text: string;
  transaction: Transaction | null;
  dateFound: boolean;
}

interface AmountMatch {
  kobo: Kobo;
  direction: 1 | -1 | 0;
  text: string;
}

const NUMBER = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?`;
const CURRENCY = String.raw`(?:NGN|₦|\bN(?=\s?\d))`;
const MONTH = String.raw`(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?`;

const BALANCE = new RegExp(
  String.raw`(?:avail(?:able)?\.?\s*|ledger\s*|clr\.?\s*|cleared\s*|book\s*)?\bbal(?:ance)?\b\.?\s*[:=]?\s*${CURRENCY}?\s*(?:${NUMBER})\s*(?:CR|DR)?`,
  'gi',
);
const ACCOUNT = /\b(?:acct|acc|account|a\/c)(?:\s*(?:no|num|number))?\.?\s*[:#=]?\s*[0-9Xx*•.]{4,}/gi;
const LABELLED_AMOUNT = new RegExp(
  String.raw`(?:\b(debit|credit|dr|cr|txn|trans(?:action)?)\s*)?\b(?:amt|amount)\b\.?\s*[:=]?\s*${CURRENCY}?\s*(${NUMBER})\s*(CR|DR)?\b`,
  'i',
);
const CURRENCY_AMOUNT = new RegExp(String.raw`${CURRENCY}\s*(${NUMBER})\s*(CR|DR)?\b`, 'i');
const PLAIN_AMOUNT = /(?<![\d/.:-])(\d{1,3}(?:,\d{3})+\.\d{2}|\d+\.\d{2})\s*(CR|DR)?\b(?![/.:-]\d)/i;
const DATE_TOKENS: readonly RegExp[] = [
  /\b\d{4}-\d{1,2}-\d{1,2}\b/,
  /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/,
  new RegExp(String.raw`\b\d{1,2}(?:st|nd|rd|th)?[\s/-]${MONTH}[\s/,-]*\d{2,4}\b`, 'i'),
  new RegExp(String.raw`\b${MONTH}\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{2,4}\b`, 'i'),
];
const TIME = /\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?\b/gi;
const NARRATION_LABEL =
  /\b(?:desc(?:ription)?|des|narr(?:ation)?|narrative|remarks?|details?|purpose|memo)\b\.?\s*[:=]\s*(.+)/i;
const NOISE_WORDS =
  /\b(?:dear\s+customer|debit\s+alert|credit\s+alert|transaction\s+(?:alert|notification)|notification|txn|trans(?:action)?|type|date|dt|time|amt|amount|value|debit|credit|dr|cr|ref(?:erence)?\s*no)\b\.?\s*[:=]?/gi;
const PROSE_WORDS =
  /\b(?:dear\s+customer|your\s+(?:a\/c|acct|account)|(?:has|have)\s+been|was|were|is|debited|credited|with|being|on|for\s+(?=[A-Z]{3,}\s+\d{4}))\b/gi;
const DEBIT_WORDS = /\b(debit|debited|dr|withdrawal|withdrawn|sent|paid|purchase)\b/i;
const CREDIT_WORDS = /\b(credit|credited|cr|received|deposit|inflow)\b/i;
const START_WORDS = /^(?:acct|acc|account|a\/c|txn|transaction|debit|credit|dr|cr|dear)\b/i;
const FEE_HINT = /\b(charges?|chrgs?|chgs?|fees?|comm(ission)?s?|levy|duty|vat|sms|maint\w*|cot|camf|emtl)\b/i;
const FROM_HINT = /\b(from|received|inflow|reversal|refund)\b/i;

const MASKED_NUMBER = /\b\d*[*Xx•]{2,}\d+\b|\b\d+[*Xx•]{2,}\d*/g;

function withoutNoise(text: string): string {
  return text.replace(BALANCE, ' ').replace(ACCOUNT, ' ').replace(MASKED_NUMBER, ' ');
}

function directionOf(marker: string | undefined): 1 | -1 | 0 {
  if (!marker) return 0;
  return /^(debit|dr)$/i.test(marker) ? -1 : /^(credit|cr)$/i.test(marker) ? 1 : 0;
}

export function findAmount(text: string): AmountMatch | null {
  const clean = withoutNoise(text);
  const labelled = clean.match(LABELLED_AMOUNT);
  if (labelled) {
    return {
      kobo: naira(Number(labelled[2]!.replace(/,/g, ''))),
      direction: directionOf(labelled[3]) || directionOf(labelled[1]),
      text: labelled[0],
    };
  }
  const marked = clean.match(CURRENCY_AMOUNT) ?? clean.match(PLAIN_AMOUNT);
  if (!marked) return null;
  return { kobo: naira(Number(marked[1]!.replace(/,/g, ''))), direction: directionOf(marked[2]), text: marked[0] };
}

export function findDate(text: string): { date: IsoDate; text: string } | null {
  for (const token of DATE_TOKENS) {
    const match = text.match(token);
    if (!match) continue;
    const date = parseDate(match[0].replace(/(\d)(st|nd|rd|th)\b/i, '$1'), 'dmy');
    if (date) return { date, text: match[0] };
  }
  return null;
}

function findNarration(text: string, amount: AmountMatch, date: string | null): string {
  const labelled = text.match(NARRATION_LABEL)?.[1];
  const source = labelled ?? text;
  let rest = withoutNoise(source).replace(TIME, ' ');
  if (!labelled) rest = rest.replace(amount.text, ' ');
  if (date) rest = rest.replace(date, ' ');
  if (!labelled) rest = rest.replace(NOISE_WORDS, ' ').replace(PROSE_WORDS, ' ');
  return rest
    .replace(/\b(?:NGN|₦)\b/gi, ' ')
    .replace(/\s*[|;]\s*/g, ' ')
    .replace(/^[\s:,.-]+|[\s:,.-]+$/g, '')
    .replace(/^your\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function guessDirection(text: string, narration: string, labelled: string | undefined): 1 | -1 {
  const outside = labelled ? text.replace(labelled, ' ') : text.replace(narration, ' ');
  const debitAt = outside.search(DEBIT_WORDS);
  const creditAt = outside.search(CREDIT_WORDS);
  if (debitAt >= 0 && (creditAt < 0 || debitAt < creditAt)) return -1;
  if (creditAt >= 0) return 1;
  if (FEE_HINT.test(narration)) return -1;
  return FROM_HINT.test(narration) ? 1 : -1;
}

export function parseAlert(text: string, number: number, today: IsoDate): ParsedAlert {
  const amount = findAmount(text);
  if (!amount || amount.kobo <= 0) return { number, text, transaction: null, dateFound: false };

  const found = findDate(text);
  const narration = findNarration(text, amount, found?.text ?? null);
  const labelled = text.match(NARRATION_LABEL)?.[1];
  const direction = amount.direction || guessDirection(withoutNoise(text), narration, labelled);

  return {
    number,
    text,
    dateFound: found !== null,
    transaction: {
      id: `alert-${number}`,
      date: found?.date ?? today,
      narration: narration || (direction < 0 ? 'Debit' : 'Credit'),
      debit: direction < 0 ? amount.kobo : 0,
      credit: direction > 0 ? amount.kobo : 0,
      balance: null,
      rowIndex: number - 1,
    },
  };
}

function isCompleteSoFar(text: string): boolean {
  return findAmount(text) !== null && (findDate(text) !== null || NARRATION_LABEL.test(text));
}

function isWholeAlert(line: string): boolean {
  return findAmount(line) !== null && findDate(line) !== null;
}

export function splitAlerts(text: string): string[] {
  const blocks = text
    .replace(/\r/g, '')
    .split(/\n[ \t]*\n|\n-{3,}\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks.flatMap((block) => {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1 && lines.every(isWholeAlert)) return lines;

    const alerts: string[][] = [];
    for (const line of lines) {
      const current = alerts[alerts.length - 1];
      const startsNew = current && START_WORDS.test(line) && isCompleteSoFar(current.join('\n'));
      if (!current || startsNew) alerts.push([line]);
      else current.push(line);
    }
    return alerts.map((alert) => alert.join('\n'));
  });
}

export function parseAlerts(text: string, today: IsoDate): ParsedAlert[] {
  return splitAlerts(text).map((alert, index) => parseAlert(alert, index + 1, today));
}
