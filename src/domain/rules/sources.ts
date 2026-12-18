export interface SourceRef {
  document: string;
  section: string;
  url: string;
}

const GUIDE_2020 = {
  document: 'CBN Guide to Charges by Banks (effective 1 January 2020)',
  url: 'https://www.cbn.gov.ng/Out/2022/CCD/Guide%20to%20Charges%20by%20Banks%20Other%20Financial%20and%20Non-Financial%20Institutions%20eff%20Jan%201%202020.pdf',
};

const GUIDE_2026 = {
  document: 'CBN Guide to Charges 2026 (effective 1 May 2026)',
  url: 'https://www.cbn.gov.ng/Out/2026/CCD/Signed%20Guide%20to%20Charges%20April%202026.pdf',
};

export const SOURCES = {
  transfer2020: { ...GUIDE_2020, section: '10.2 Electronic funds transfer: ₦10 below ₦5,000, ₦25 up to ₦50,000, ₦50 above' },
  transfer2026: { ...GUIDE_2026, section: '7.2.2 Inter-bank transfers: free up to ₦5,000, ₦10 up to ₦50,000, ₦50 above' },
  card2020: { ...GUIDE_2020, section: '10.4.2 Naira card maintenance: none on current accounts, max ₦50 per quarter on savings' },
  card2026: { ...GUIDE_2026, section: '8.2.2 Naira debit/credit card maintenance: no charge' },
  email2020: { ...GUIDE_2020, section: '10.10.2 Email alerts: no charge' },
  email2026: { ...GUIDE_2026, section: '10.14.2 Email alerts: no charge' },
  sms2020: { ...GUIDE_2020, section: '10.10.1 SMS alerts: cost recovery only' },
  sms2026: { ...GUIDE_2026, section: '10.14.1 SMS alerts: cost recovery only' },
  camf2020: { ...GUIDE_2020, section: '3.1 Current account maintenance: max ₦1 per mille of debits to third parties' },
  camf2026: { ...GUIDE_2026, section: '3.1 Current account maintenance: max ₦0.5 per mille in 2026, zero from 2027' },
  emtl: {
    document: 'Finance Act 2020: Electronic Money Transfer Levy',
    section: '₦50 on electronic receipts of ₦10,000 and above, paid by the receiver',
    url: 'https://www.vanguardngr.com/?p=2794139',
  },
  stampDuty: {
    document: 'Nigeria Tax Act 2025: stamp duty on electronic transfers (from 1 January 2026)',
    section: '₦50 on transfers of ₦10,000 and above, paid by the sender',
    url: 'https://nairametrics.com/2025/12/31/bank-transfers-senders-to-pay-n50-stamp-duty-from-january-1-2026',
  },
  complaints: {
    document: 'CBN: How to lodge a complaint',
    section: 'Banks must resolve complaints on excess charges within 30 days, then escalate to cpd@cbn.gov.ng',
    url: 'https://www.cbn.gov.ng/FinInc/FinLit/LodgeComplaint.html',
  },
} satisfies Record<string, SourceRef>;

export const GUIDE_2020_FROM = '2020-01-01';
export const GUIDE_2020_TO = '2026-04-30';
export const GUIDE_2026_FROM = '2026-05-01';
export const STAMP_DUTY_FROM = '2026-01-01';
export const EMTL_TO = '2025-12-31';
