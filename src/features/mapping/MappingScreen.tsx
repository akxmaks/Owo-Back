import { useMemo, useState } from 'react';
import type { StatementState } from '../../app/useAuditFlow.ts';
import type { AccountType } from '../../domain/transaction.ts';
import type { ColumnMapping } from '../../parsing/columns/guessColumns.ts';
import { Button } from '../../ui/Button.tsx';
import { Paper } from '../../ui/Paper.tsx';

type Role = 'date' | 'narration' | 'debit' | 'credit' | 'amount' | 'balance' | 'ignore';

const ROLE_LABELS: Record<Role, string> = {
  date: 'Date',
  narration: 'Description',
  debit: 'Money out',
  credit: 'Money in',
  amount: 'Amount (+/−)',
  balance: 'Balance',
  ignore: 'Not needed',
};

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'savings', label: 'Savings' },
  { value: 'current', label: 'Current' },
  { value: 'unknown', label: 'Not sure' },
];

function rolesFrom(mapping: ColumnMapping | null, width: number): Role[] {
  const roles: Role[] = Array.from({ length: width }, () => 'ignore');
  if (!mapping) return roles;
  const assign = (index: number | null, role: Role) => {
    if (index !== null && index < width) roles[index] = role;
  };
  assign(mapping.date, 'date');
  assign(mapping.narration, 'narration');
  assign(mapping.debit, 'debit');
  assign(mapping.credit, 'credit');
  assign(mapping.amount, 'amount');
  assign(mapping.balance, 'balance');
  return roles;
}

function mappingFrom(roles: readonly Role[], base: ColumnMapping | null): ColumnMapping | null {
  const find = (role: Role) => {
    const index = roles.indexOf(role);
    return index >= 0 ? index : null;
  };
  const date = find('date');
  const narration = find('narration');
  const debit = find('debit');
  const credit = find('credit');
  const amount = find('amount');
  if (date === null || narration === null || (debit === null && credit === null && amount === null)) return null;
  return { date, narration, debit, credit, amount, balance: find('balance'), dateOrder: base?.dateOrder ?? 'dmy' };
}

interface MappingScreenProps {
  statement: StatementState;
  error: string | null;
  onConfirm: (mapping: ColumnMapping, accountType: AccountType) => void;
  onBack: () => void;
}

export function MappingScreen({ statement, error, onConfirm, onBack }: MappingScreenProps) {
  const { table, guess } = statement;
  const preview = useMemo(() => table.rows.slice(guess.headerRow + 1, guess.headerRow + 7), [table, guess]);
  const width = Math.max(guess.headers.length, ...preview.map((row) => row.length));
  const [roles, setRoles] = useState<Role[]>(() => rolesFrom(guess.mapping, width));
  const [accountType, setAccountType] = useState<AccountType>(statement.accountType);
  const mapping = mappingFrom(roles, guess.mapping);

  return (
    <div className="pt-4">
      <h1 className="wide text-[clamp(2rem,6vw,3.2rem)] font-extrabold leading-[0.95] tracking-[-0.01em] text-paper">
        Check the columns
      </h1>
      <p className="mt-4 max-w-[56ch] leading-relaxed text-mint">
        We read <span className="font-semibold text-paper">{statement.fileName}</span>. Make sure each column has the right
        name, then pick your account type. Some CBN rules depend on it.
      </p>

      <Paper className="mt-8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-paper-shade">
                {roles.map((role, index) => (
                  <th key={index} scope="col" className="border-b border-rule p-2 align-bottom font-normal">
                    <span className="block truncate pb-1 text-xs text-ink-soft">{guess.headers[index] || `Column ${index + 1}`}</span>
                    <select
                      aria-label={`Column ${index + 1}`}
                      value={role}
                      onChange={(event) =>
                        setRoles((current) => current.map((value, position) => (position === index ? (event.target.value as Role) : value)))
                      }
                      className={`w-full rounded-md border px-2 py-1.5 font-semibold ${role === 'ignore' ? 'border-rule text-ink-soft' : 'border-flag text-ink'}`}
                    >
                      {Object.entries(ROLE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular">
              {preview.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-b border-rule last:border-0">
                  {roles.map((_, index) => (
                    <td key={index} className="max-w-[16rem] truncate p-2 text-ink">
                      {row[index] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Paper>

      <fieldset className="mt-8">
        <legend className="font-semibold text-paper">Account type</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {ACCOUNT_TYPES.map(({ value, label }) => (
            <label
              key={value}
              className={`cursor-pointer rounded-full px-5 py-2.5 font-medium ring-1 transition-colors ${
                accountType === value ? 'bg-paper text-ink ring-paper' : 'text-mint ring-mint/50 hover:ring-mint'
              }`}
            >
              <input type="radio" name="accountType" value={value} checked={accountType === value} onChange={() => setAccountType(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {(error || !mapping) && (
        <p role="alert" className="mt-6 rounded-[2px] bg-stamp-wash px-4 py-3 text-sm font-medium text-stamp">
          {error ?? 'Pick a Date, a Description and either Money out / Money in or Amount to continue.'}
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Button disabled={!mapping} onClick={() => mapping && onConfirm(mapping, accountType)}>
          Check my charges
        </Button>
        <Button tone="onField" onClick={onBack}>
          Choose another file
        </Button>
      </div>
    </div>
  );
}
