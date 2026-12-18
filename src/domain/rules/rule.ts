import type { Finding } from '../audit/finding.ts';
import type { AccountType, ClassifiedTransaction, FeeTransaction } from '../transaction.ts';

export interface AuditContext {
  transactions: readonly ClassifiedTransaction[];
  byId: ReadonlyMap<string, ClassifiedTransaction>;
  fees: readonly FeeTransaction[];
  vatByParent: ReadonlyMap<string, readonly FeeTransaction[]>;
  accountType: AccountType;
}

export interface Rule {
  id: string;
  check: (context: AuditContext) => Finding[];
}
