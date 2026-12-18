import { useEffect } from 'react';
import { AuditScreen } from '../features/audit/AuditScreen.tsx';
import { ClaimScreen } from '../features/claim/ClaimScreen.tsx';
import { MappingScreen } from '../features/mapping/MappingScreen.tsx';
import { UploadScreen } from '../features/upload/UploadScreen.tsx';
import { Logo } from '../ui/Logo.tsx';
import { useOfflineReady } from './offline.ts';
import { useAuditFlow } from './useAuditFlow.ts';

export function App() {
  const flow = useAuditFlow();
  const offlineReady = useOfflineReady();
  const showRestart = flow.step === 'audit' || flow.step === 'claim';

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [flow.step]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="on-field bg-[linear-gradient(100deg,var(--color-field-deep),var(--color-field)_55%,var(--color-field-bright))]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          {showRestart && (
            <button type="button" onClick={flow.restart} className="rounded-md text-sm font-medium text-mint underline-offset-4 hover:underline">
              Check another statement
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <main className="flex-1">
          {flow.step === 'upload' && (
            <UploadScreen
              busy={flow.busy}
              error={flow.error}
              offlineReady={offlineReady}
              locked={flow.locked ? { fileName: flow.locked.file.name, wrongPassword: flow.locked.wrongPassword } : null}
              onFile={flow.openFile}
              onSample={flow.openSample}
              onUnlock={flow.unlock}
              onCancelUnlock={flow.cancelUnlock}
            />
          )}
          {flow.step === 'mapping' && flow.statement && (
            <MappingScreen statement={flow.statement} error={flow.error} onConfirm={flow.runCheck} onBack={flow.restart} />
          )}
          {flow.step === 'audit' && flow.audit && flow.statement && (
            <AuditScreen audit={flow.audit} onClaim={() => flow.setStep('claim')} />
          )}
          {flow.step === 'claim' && flow.audit && (
            <ClaimScreen audit={flow.audit} onBack={() => flow.setStep('audit')} />
          )}
        </main>

        <footer className="mt-16 border-t border-rule pt-6 text-sm leading-relaxed text-ink-soft">
          Owo Back checks charges against public CBN rules and the Nigeria Tax Act. It is not legal or financial advice.
          Your statement is read in this browser and is never uploaded.
        </footer>
      </div>
    </div>
  );
}
