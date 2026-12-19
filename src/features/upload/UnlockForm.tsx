import { useState, type FormEvent } from 'react';
import { Button } from '../../ui/Button.tsx';

export interface LockedInfo {
  fileName: string;
  wrongPassword: boolean;
}

interface UnlockFormProps {
  locked: LockedInfo;
  busy: boolean;
  onUnlock: (password: string) => void;
  onCancel: () => void;
}

export function UnlockForm({ locked, busy, onUnlock, onCancel }: UnlockFormProps) {
  const [password, setPassword] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (password !== '') onUnlock(password);
  };

  return (
    <form onSubmit={submit} className="px-3 py-5 sm:px-5 sm:py-6">
      <p className="text-2xl font-bold leading-tight tracking-[-0.01em]">This statement is locked</p>
      <p className="mt-2 max-w-[52ch] break-words leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">{locked.fileName}</span> needs a password. Banks usually send it with the statement, in the
        email or in the app. It is used only on this device.
      </p>
      <label htmlFor="statement-password" className="mt-6 block font-semibold">
        Password
      </label>
      <input
        id="statement-password"
        type="password"
        autoComplete="off"
        autoFocus
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        aria-invalid={locked.wrongPassword}
        aria-describedby={locked.wrongPassword ? 'statement-password-error' : undefined}
        className={`mt-2 w-full max-w-sm rounded-[3px] border bg-paper px-3 py-3 text-base ${locked.wrongPassword ? 'border-stamp' : 'border-rule'}`}
      />
      {locked.wrongPassword && (
        <p id="statement-password-error" role="alert" className="mt-2 text-sm font-medium text-stamp">
          That password did not work. Check it and try again.
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="submit" disabled={busy || password === ''}>
          {busy ? 'Opening…' : 'Open statement'}
        </Button>
        <Button tone="quiet" disabled={busy} onClick={onCancel}>
          Choose another file
        </Button>
      </div>
    </form>
  );
}
