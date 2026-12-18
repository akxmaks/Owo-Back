import { useEffect } from 'react';
import { AuditScreen } from '../features/audit/AuditScreen.tsx';
import { ClaimScreen } from '../features/claim/ClaimScreen.tsx';
import { MappingScreen } from '../features/mapping/MappingScreen.tsx';
import { UploadScreen } from '../features/upload/UploadScreen.tsx';
import { Logo } from '../ui/Logo.tsx';
import { useAuditFlow } from './useAuditFlow.ts';

export function App() {
  const flow = useAuditFlow();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [flow.step]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 pb-16 sm:px-8">
      <header className="flex items-center justify-between py-6">
        <Logo onClick={flow.step === 'upload' ? undefined : flow.restart} />
        {flow.step !== 'upload' && (
          <button type="button" onClick={flow.restart} className="rounded-md text-sm font-medium text-mint underline-offset-4 hover:underline">
            <span className="sm:hidden">Start over</span>
            <span className="hidden sm:inline">Check another statement</span>
          </button>
        )}
      </header>

      <main className="flex-1">
        {flow.step === 'upload' && (
          <UploadScreen busy={flow.busy} error={flow.error} onFile={flow.openFile} onSample={flow.openSample} />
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

      <footer className="mt-16 text-sm leading-relaxed text-mint/80">
        Owo Back checks charges against public CBN rules and the Nigeria Tax Act. It is not legal or financial advice.
        Your statement is read in this browser and is never uploaded.
      </footer>
    </div>
  );
}
