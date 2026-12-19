import { SOURCES, type SourceRef } from '../../domain/rules/sources.ts';

export type MythAnswer = 'myth' | 'fact';

export interface Myth {
  claim: string;
  answer: MythAnswer;
  explanation: string;
  source: SourceRef;
}

export const MYTHS: readonly Myth[] = [
  {
    claim: 'Your bank can charge you for every transfer you make.',
    answer: 'myth',
    explanation: 'From 1 May 2026, transfers of ₦5,000 and below are free. Above that, at most ₦10 up to ₦50,000 and ₦50 above.',
    source: SOURCES.transfer2026,
  },
  {
    claim: 'Email alerts cost money.',
    answer: 'myth',
    explanation: 'Email alerts are always free. Any charge for them can be claimed back.',
    source: SOURCES.email2026,
  },
  {
    claim: 'The person who receives the money pays the ₦50 stamp duty.',
    answer: 'myth',
    explanation: 'Since 1 January 2026 the sender pays it, and only on transfers of ₦10,000 and above.',
    source: SOURCES.stampDuty,
  },
  {
    claim: 'A ₦50 fee on a ₦70,000 transfer is allowed.',
    answer: 'fact',
    explanation: '₦50 is the CBN limit for transfers above ₦50,000.',
    source: SOURCES.transfer2026,
  },
  {
    claim: 'Banks can charge a card maintenance fee every quarter.',
    answer: 'myth',
    explanation: 'Since 1 May 2026, naira debit and credit cards have no maintenance charge at all.',
    source: SOURCES.card2026,
  },
  {
    claim: 'Savings accounts pay account maintenance too.',
    answer: 'myth',
    explanation: 'Account maintenance is allowed only on current accounts, at most ₦0.50 per ₦1,000 paid to others in 2026.',
    source: SOURCES.camf2026,
  },
  {
    claim: 'Your bank has 30 days to settle a complaint about excess charges.',
    answer: 'fact',
    explanation: 'If it doesn’t, you can take the complaint to the CBN at cpd@cbn.gov.ng.',
    source: SOURCES.complaints,
  },
  {
    claim: 'SMS alerts can cost whatever your bank decides.',
    answer: 'myth',
    explanation: 'Banks may only recover what the SMS actually costs them.',
    source: SOURCES.sms2026,
  },
];
