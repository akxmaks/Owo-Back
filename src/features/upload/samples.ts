import type { AccountType } from '../../domain/transaction.ts';

export type SampleId = 'shop' | 'student' | 'trader';

export interface SampleStatement {
  id: SampleId;
  file: string;
  type: string;
  accountType: AccountType;
  label: string;
}

export const SAMPLES: Readonly<Record<SampleId, SampleStatement>> = {
  shop: { id: 'shop', file: 'demo-statement.pdf', type: 'application/pdf', accountType: 'current', label: 'Chika, a shop owner, bank PDF' },
  student: { id: 'student', file: 'ada-wallet-statement.csv', type: 'text/csv', accountType: 'savings', label: 'Ada, a student on a fintech app' },
  trader: { id: 'trader', file: 'musa-trading-statement.xls', type: 'application/vnd.ms-excel', accountType: 'current', label: 'Musa, a trader with a bank Excel file' },
};
