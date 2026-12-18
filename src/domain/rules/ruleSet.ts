import { accountMaintenance } from './checks/accountMaintenance.ts';
import { cardMaintenance2020, cardMaintenance2026 } from './checks/cardMaintenance.ts';
import { duplicateFee } from './checks/duplicateFee.ts';
import { emailAlert2020, emailAlert2026 } from './checks/emailAlert.ts';
import { smsAlert } from './checks/smsAlert.ts';
import { limit2020, limit2026, transferFeeRule } from './checks/transferFee.ts';
import { transferLevy2020, transferLevy2026 } from './checks/transferLevy.ts';
import type { Rule } from './rule.ts';
import { GUIDE_2020_FROM, GUIDE_2020_TO, GUIDE_2026_FROM, SOURCES } from './sources.ts';

export const RULES: readonly Rule[] = [
  transferFeeRule({
    ruleId: 'transfer-fee-2020',
    from: GUIDE_2020_FROM,
    to: GUIDE_2020_TO,
    limitFor: limit2020,
    source: SOURCES.transfer2020,
  }),
  transferFeeRule({
    ruleId: 'transfer-fee-2026',
    from: GUIDE_2026_FROM,
    to: null,
    limitFor: limit2026,
    source: SOURCES.transfer2026,
  }),
  cardMaintenance2020,
  cardMaintenance2026,
  emailAlert2020,
  emailAlert2026,
  accountMaintenance,
  transferLevy2020,
  transferLevy2026,
  duplicateFee,
  smsAlert,
];
