import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { UploadScreen } from '../features/upload/UploadScreen.tsx';
import { Logo } from '../ui/Logo.tsx';
import { BackButton } from './BackButton.tsx';
import { FlowSteps } from './FlowSteps.tsx';
import { useOfflineReady } from './offline.ts';
import { SiteFooter } from './SiteFooter.tsx';
import { useAuditFlow } from './useAuditFlow.ts';
import { BACK_LABEL, useStepHistory } from './useStepHistory.ts';

const loadMapping = () => import('../features/mapping/MappingScreen.tsx');
const loadAudit = () => import('../features/audit/AuditScreen.tsx');
const loadClaim = () => import('../features/claim/ClaimScreen.tsx');

const MappingScreen = lazy(() => loadMapping().then((module) => ({ default: module.MappingScreen })));
const AuditScreen = lazy(() => loadAudit().then((module) => ({ default: module.AuditScreen })));
const ClaimScreen = lazy(() => loadClaim().then((module) => ({ default: module.ClaimScreen })));

function preloadScreens() {
  void loadMapping();
  void loadAudit();
  void loadClaim();
}

function StepLoading() {
  return (
    <div className="grid min-h-[50dvh] place-items-center">
      <span className="size-8 animate-spin rounded-full border-[3px] border-flag-wash border-t-flag" aria-label="Loading" />
    </div>
  );
}

function StepFrame({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <Suspense fallback={<StepLoading />}>{children}</Suspense>
    </motion.div>
  );
}

export function App() {
  const flow = useAuditFlow();
  const offlineReady = useOfflineReady();
  const goBack = useStepHistory(flow.step, flow.showStep);
  const showRestart = flow.step === 'audit' || flow.step === 'claim';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [flow.step]);

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1200));
    idle(preloadScreens);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="on-field bg-[linear-gradient(100deg,var(--color-field-deep),var(--color-field)_55%,var(--color-field-bright))] pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-[max(1.25rem,env(safe-area-inset-left))] py-4 sm:px-8">
          <Logo />
          {showRestart && (
            <button
              type="button"
              onClick={flow.restart}
              className="rounded-md text-sm font-medium text-mint underline-offset-4 hover:underline"
            >
              Check another statement
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-8 sm:px-8 sm:pt-12">
        {flow.step !== 'upload' && (
          <div className="mb-8 flex max-w-3xl items-center gap-3 sm:mb-10 sm:gap-5">
            <BackButton label={BACK_LABEL[flow.step]} onBack={goBack} />
            <div className="min-w-0 flex-1">
              <FlowSteps current={flow.step} />
            </div>
          </div>
        )}
        <main className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            {flow.step === 'upload' && (
              <StepFrame key="upload">
                <UploadScreen
                  busy={flow.busy}
                  error={flow.error}
                  offlineReady={offlineReady}
                  locked={
                    flow.locked
                      ? {
                          fileName: flow.locked.file.name,
                          wrongPassword: flow.locked.wrongPassword,
                        }
                      : null
                  }
                  onFile={flow.openFile}
                  onSample={flow.openSample}
                  onUnlock={flow.unlock}
                  onCancelUnlock={flow.cancelUnlock}
                />
              </StepFrame>
            )}
            {flow.step === 'mapping' && flow.statement && (
              <StepFrame key="mapping">
                <MappingScreen statement={flow.statement} error={flow.error} onConfirm={flow.runCheck} onBack={flow.restart} />
              </StepFrame>
            )}
            {flow.step === 'audit' && flow.audit && flow.statement && (
              <StepFrame key="audit">
                <AuditScreen audit={flow.audit} onClaim={() => flow.setStep('claim')} />
              </StepFrame>
            )}
            {flow.step === 'claim' && flow.audit && (
              <StepFrame key="claim">
                <ClaimScreen audit={flow.audit} onBack={() => flow.setStep('audit')} />
              </StepFrame>
            )}
          </AnimatePresence>
        </main>

        <SiteFooter report={flow.audit?.report ?? null} />
      </div>
    </div>
  );
}
