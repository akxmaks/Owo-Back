import { auditClassified, prepareTransactions } from '../../domain/audit/runAudit.ts';
import { countsTowardOwed, type Finding } from '../../domain/audit/finding.ts';
import { formatNaira, type Kobo } from '../../domain/money.ts';
import { GUIDE_2026_FROM, SOURCES, STAMP_DUTY_FROM, type SourceRef } from '../../domain/rules/sources.ts';
import { isFee, type ClassifiedTransaction, type FeeKind, type FeeTransaction, type MovementKind } from '../../domain/transaction.ts';
import type { ParsedAlert } from '../../parsing/alerts/parseAlerts.ts';

export type VerdictTone = 'owed' | 'review' | 'fine' | 'unknown' | 'context' | 'unread';

export interface AlertVerdict {
  number: number;
  label: string;
  date: string | null;
  dateFound: boolean;
  narration: string;
  amountKobo: Kobo;
  isDebit: boolean;
  tone: VerdictTone;
  headline: string;
  detail: string;
  source: SourceRef | null;
}

export interface AlertJudgement {
  verdicts: AlertVerdict[];
  owedKobo: Kobo;
  reviewKobo: Kobo;
  owedCount: number;
}

const FEE_LABELS: Record<FeeKind, string> = {
  transfer_fee: 'Transfer charge',
  vat: 'VAT',
  stamp_duty: 'Stamp duty',
  emtl: 'Transfer levy',
  sms_alert: 'SMS alert charge',
  email_alert: 'Email alert charge',
  card_maintenance: 'Card maintenance',
  account_maintenance: 'Account maintenance',
  atm_fee: 'ATM charge',
  other_fee: 'Other charge',
};

const MOVEMENT_LABELS: Record<MovementKind, string> = {
  transfer_out: 'Money sent',
  transfer_in: 'Money received',
  pos: 'Card payment',
  atm: 'Cash withdrawal',
  other_debit: 'Debit',
  other_credit: 'Credit',
};

const NEEDS_TRANSFER = 'Paste the alert for the transfer too, so we can see how much was sent.';

function alertNumberOf(id: string | null, numbers: ReadonlyMap<string, number>): string {
  const number = id ? numbers.get(id) : undefined;
  return number ? `alert ${number}` : 'another alert';
}

function findingFor(fee: FeeTransaction, findings: readonly Finding[]): Finding | undefined {
  return findings.find((item) => item.primaryId === fee.id);
}

function feeVerdict(
  fee: FeeTransaction,
  byId: ReadonlyMap<string, ClassifiedTransaction>,
  findings: readonly Finding[],
  numbers: ReadonlyMap<string, number>,
): Pick<AlertVerdict, 'tone' | 'headline' | 'detail' | 'source'> {
  const after2026 = fee.date >= GUIDE_2026_FROM;
  if (fee.feeKind === 'sms_alert') {
    return {
      tone: 'review',
      headline: 'Ask your bank',
      detail: 'SMS alerts may cost only what the SMS costs the bank. Ask your bank to explain this amount.',
      source: after2026 ? SOURCES.sms2026 : SOURCES.sms2020,
    };
  }

  const found = findingFor(fee, findings);
  if (found) {
    return found.severity === 'review'
      ? { tone: 'review', headline: 'Ask your bank', detail: found.explanation, source: found.source }
      : { tone: 'owed', headline: `May be owed ${formatNaira(found.amountKobo)}`, detail: found.explanation, source: found.source };
  }

  const parent = fee.parentId ? byId.get(fee.parentId) : undefined;

  if (fee.feeKind === 'vat') {
    if (!parent) return { tone: 'unknown', headline: 'Not enough to check', detail: 'Paste the charge this VAT was taken on.', source: null };
    const parentFinding = findings.find((item) => item.primaryId === parent.id && item.evidence.includes(fee.id));
    return parentFinding
      ? { tone: 'owed', headline: 'Counted above', detail: `VAT on the charge in ${alertNumberOf(parent.id, numbers)}, included in its amount.`, source: null }
      : { tone: 'fine', headline: 'Looks fine', detail: `7.5% VAT on the charge in ${alertNumberOf(parent.id, numbers)}.`, source: null };
  }

  if (fee.feeKind === 'transfer_fee') {
    if (!parent || parent.debit <= 0) return { tone: 'unknown', headline: 'Not enough to check', detail: NEEDS_TRANSFER, source: null };
    return {
      tone: 'fine',
      headline: 'Within the limit',
      detail: `Allowed for a ${formatNaira(parent.debit)} transfer on this date.`,
      source: after2026 ? SOURCES.transfer2026 : SOURCES.transfer2020,
    };
  }

  if (fee.feeKind === 'stamp_duty' || fee.feeKind === 'emtl') {
    if (!parent) return { tone: 'unknown', headline: 'Not enough to check', detail: NEEDS_TRANSFER, source: null };
    const stampDutyEra = fee.date >= STAMP_DUTY_FROM;
    return {
      tone: 'fine',
      headline: 'Looks right',
      detail: stampDutyEra
        ? '₦50 on a transfer of ₦10,000 or more, paid by the sender.'
        : '₦50 on money of ₦10,000 or more received.',
      source: stampDutyEra ? SOURCES.stampDuty : SOURCES.emtl,
    };
  }

  if (fee.feeKind === 'card_maintenance') {
    return {
      tone: 'unknown',
      headline: 'Depends on your account',
      detail: 'Before 1 May 2026 it was allowed only on savings accounts, up to ₦50 a quarter. Never on current accounts.',
      source: SOURCES.card2020,
    };
  }

  if (fee.feeKind === 'account_maintenance') {
    return {
      tone: 'unknown',
      headline: 'Needs your statement',
      detail: 'The cap depends on a whole month of payments, so one alert is not enough. Check your statement above.',
      source: after2026 ? SOURCES.camf2026 : SOURCES.camf2020,
    };
  }

  return { tone: 'unknown', headline: 'Not checked', detail: 'Owo Back does not check this kind of charge yet.', source: null };
}

export function judgeAlerts(alerts: readonly ParsedAlert[]): AlertJudgement {
  const readable = alerts.flatMap((alert) => (alert.transaction ? [alert.transaction] : []));
  const classified = prepareTransactions(readable);
  const report = auditClassified(classified, 'unknown');
  const byId = new Map(classified.map((row) => [row.id, row]));
  const numbers = new Map(alerts.flatMap((alert) => (alert.transaction ? [[alert.transaction.id, alert.number] as const] : [])));
  const children = new Map<string, string[]>();
  for (const row of classified) {
    if (isFee(row) && row.parentId) children.set(row.parentId, [...(children.get(row.parentId) ?? []), row.id]);
  }

  const verdicts = alerts.map((alert): AlertVerdict => {
    const row = alert.transaction ? byId.get(alert.transaction.id) : undefined;
    if (!row) {
      return {
        number: alert.number,
        label: 'Could not read',
        date: null,
        dateFound: false,
        narration: alert.text.split('\n')[0] ?? '',
        amountKobo: 0,
        isDebit: true,
        tone: 'unread',
        headline: 'No amount found',
        detail: 'Paste the whole alert, including the line with the amount.',
        source: null,
      };
    }

    const base = {
      number: alert.number,
      date: row.date,
      dateFound: alert.dateFound,
      narration: row.narration,
      amountKobo: row.debit || row.credit,
      isDebit: row.debit > 0,
    };

    if (isFee(row)) {
      return { ...base, label: FEE_LABELS[row.feeKind], ...feeVerdict(row, byId, report.findings, numbers) };
    }

    const linked = children.get(row.id) ?? [];
    return {
      ...base,
      label: MOVEMENT_LABELS[row.kind],
      tone: 'context',
      headline: 'Not a charge',
      detail:
        linked.length > 0
          ? `Used to check ${linked.map((id) => alertNumberOf(id, numbers)).join(' and ')}.`
          : 'Paste the charges taken on it to check them.',
      source: null,
    };
  });

  return {
    verdicts,
    owedKobo: report.owedKobo,
    reviewKobo: report.reviewKobo,
    owedCount: report.findings.filter(countsTowardOwed).length,
  };
}
