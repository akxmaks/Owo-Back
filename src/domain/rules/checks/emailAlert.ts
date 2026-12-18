import { formatNaira } from '../../money.ts';
import { finding, feesInRange, owedWithVat } from '../helpers.ts';
import type { Rule } from '../rule.ts';
import { GUIDE_2020_FROM, GUIDE_2020_TO, GUIDE_2026_FROM, SOURCES, type SourceRef } from '../sources.ts';

function emailAlertRule(ruleId: string, from: string, to: string | null, source: SourceRef): Rule {
  return {
    id: ruleId,
    check: (context) =>
      feesInRange(context, ['email_alert'], from, to).map((fee) => {
        const { amount, evidence } = owedWithVat(context, fee, fee.debit);
        return finding({
          ruleId,
          severity: 'overcharge',
          fee,
          primaryId: fee.id,
          title: 'Email alerts must be free',
          explanation: `${formatNaira(fee.debit)} was charged for email alerts. The CBN guide says email alerts carry no charge.`,
          amountKobo: amount,
          evidence,
          source,
        });
      }),
  };
}

export const emailAlert2020 = emailAlertRule('email-alert-2020', GUIDE_2020_FROM, GUIDE_2020_TO, SOURCES.email2020);
export const emailAlert2026 = emailAlertRule('email-alert-2026', GUIDE_2026_FROM, null, SOURCES.email2026);
