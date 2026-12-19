import { useCallback, useState } from 'react';
import type { AuditReport } from '../domain/audit/finding.ts';
import { auditClassified, prepareTransactions } from '../domain/audit/runAudit.ts';
import type { AccountType, ClassifiedTransaction } from '../domain/transaction.ts';
import { guessAccountType } from '../parsing/accountType.ts';
import { guessColumns, type ColumnGuess, type ColumnMapping } from '../parsing/columns/guessColumns.ts';
import { normalize } from '../parsing/normalize.ts';
import type { RawTable } from '../parsing/rawTable.ts';
import { readStatement } from '../parsing/readStatement.ts';
import { chargeCount, flaggedChargeCount, markedRows } from '../features/audit/summarize.ts';
import { SAMPLES, type SampleId } from '../features/upload/samples.ts';

export type Step = 'upload' | 'mapping' | 'audit' | 'claim';

export interface StatementState {
  fileName: string;
  table: RawTable;
  guess: ColumnGuess;
  accountType: AccountType;
}

export interface LockedFile {
  file: File;
  wrongPassword: boolean;
}

export interface AuditState {
  transactions: ClassifiedTransaction[];
  byId: Map<string, ClassifiedTransaction>;
  report: AuditReport;
  skippedRows: number;
  charges: number;
  flagged: number;
}

export function useAuditFlow() {
  const [step, setStep] = useState<Step>('upload');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statement, setStatement] = useState<StatementState | null>(null);
  const [audit, setAudit] = useState<AuditState | null>(null);
  const [locked, setLocked] = useState<LockedFile | null>(null);

  const openFile = useCallback(async (file: File, password?: string, accountTypeHint?: AccountType) => {
    setBusy(true);
    setError(null);
    const result = await readStatement(file, password);
    setBusy(false);
    if (!result.ok) {
      const { problem, message } = result.error;
      if (problem === 'failed') {
        setLocked(null);
        setError(message);
      } else {
        setLocked({ file, wrongPassword: problem === 'wrong_password' });
      }
      return;
    }
    setLocked(null);
    const guess = guessColumns(result.value);
    const guessed = guessAccountType(result.value, guess.headerRow);
    setStatement({
      fileName: file.name,
      table: result.value,
      guess,
      accountType: guessed === 'unknown' && accountTypeHint ? accountTypeHint : guessed,
    });
    setStep('mapping');
  }, []);

  const openSample = useCallback(
    async (id: SampleId = 'shop') => {
      const sample = SAMPLES[id];
      setBusy(true);
      setError(null);
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}samples/${sample.file}`);
        if (!response.ok) throw new Error(String(response.status));
        const blob = await response.blob();
        await openFile(new File([blob], sample.file, { type: sample.type }), undefined, sample.accountType);
      } catch {
        setBusy(false);
        setError('The sample statement could not be loaded. Check your connection and try again.');
      }
    },
    [openFile],
  );

  const unlock = useCallback(
    (password: string) => {
      if (locked) void openFile(locked.file, password);
    },
    [locked, openFile],
  );

  const cancelUnlock = useCallback(() => setLocked(null), []);

  const runCheck = useCallback(
    (mapping: ColumnMapping, accountType: AccountType) => {
      if (!statement) return;
      const { transactions: rows, skippedRows } = normalize(statement.table, statement.guess.headerRow, mapping);
      if (rows.length === 0) {
        setError('No transactions were found with these columns. Check that the date and amount columns are right.');
        return;
      }
      const transactions = prepareTransactions(rows);
      const byId = new Map(transactions.map((row) => [row.id, row]));
      const report = auditClassified(transactions, accountType);
      setAudit({
        transactions,
        byId,
        report,
        skippedRows,
        charges: chargeCount(transactions),
        flagged: flaggedChargeCount(markedRows(report, byId)),
      });
      setStatement({ ...statement, accountType });
      setError(null);
      setStep('audit');
    },
    [statement],
  );

  const restart = useCallback(() => {
    setStatement(null);
    setAudit(null);
    setError(null);
    setLocked(null);
    setStep('upload');
  }, []);

  const showStep = useCallback(
    (target: Step): Step => {
      if (target === 'mapping' && statement) {
        setStep('mapping');
        return 'mapping';
      }
      if ((target === 'audit' || target === 'claim') && audit) {
        setStep(target);
        return target;
      }
      restart();
      return 'upload';
    },
    [statement, audit, restart],
  );

  return { step, setStep, showStep, busy, error, statement, audit, locked, openFile, openSample, unlock, cancelUnlock, runCheck, restart };
}
