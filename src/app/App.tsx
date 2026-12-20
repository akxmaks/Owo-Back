import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { lazy, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { UploadScreen } from '../features/upload/UploadScreen.tsx';
import { ExternalIcon } from '../ui/ExternalIcon.tsx';
import { Logo } from '../ui/Logo.tsx';
import { BackButton } from './BackButton.tsx';
import { CommandPalette, isMac, openPalette, type Command } from './CommandPalette.tsx';
import { NightToggle, useNight } from './NightToggle.tsx';
import { FlowSteps } from './FlowSteps.tsx';
import { BackToTop, ScrollRuler, useActiveSection, useAwayTitle } from './homeChrome.tsx';
import { useOfflineReady } from './offline.ts';
import { SheetFrame } from './SheetFrame.tsx';
import { SiteFooter } from './SiteFooter.tsx';
import { TitleBlock } from './TitleBlock.tsx';
import { useAuditFlow } from './useAuditFlow.ts';
import { BACK_LABEL, useStepHistory } from './useStepHistory.ts';

const SOURCE_URL = 'https://github.com/akxmaks/Owo-Back';
const SECTION_LINKS = [
  { id: 'how', label: 'How it works' },
  { id: 'rules', label: 'Rules' },
  { id: 'fees', label: 'Fee check' },
  { id: 'alerts', label: 'Debit alerts' },
  { id: 'myths', label: 'Myth or fact' },
];
const SECTION_IDS = SECTION_LINKS.map((link) => link.id);
const JUMPS = [
  { id: 'how', label: 'How it works' },
  { id: 'rules', label: 'What it checks' },
  { id: 'timeline', label: 'What changed, and when' },
  { id: 'fees', label: 'Check one transfer' },
  { id: 'alerts', label: 'Check a debit alert' },
  { id: 'myths', label: 'Myth or fact' },
  { id: 'faq-title', label: 'Questions' },
];

function jumpTo(id: string) {
  const target = document.getElementById(id);
  const section = target?.closest('section') ?? target;
  section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const HEADER_ACTION =
  'inline-flex h-9 shrink-0 items-center gap-2 rounded-[3px] bg-flag-wash px-3 text-sm font-medium text-flag ring-1 ring-flag/35 transition-colors hover:bg-flag hover:text-paper disabled:opacity-60';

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
  const activeSection = useActiveSection(flow.step === 'upload' ? SECTION_IDS : []);
  useAwayTitle();
  const { night, toggle: toggleNight } = useNight();
  const commands = useMemo<Command[]>(() => {
    const top: Command = { id: 'top', label: 'Back to the top', group: 'Page', run: () => window.scrollTo({ top: 0 }) };
    const theme: Command = {
      id: 'night',
      label: night ? 'Switch to the day drawing' : 'Switch to the night drawing',
      group: 'Page',
      keywords: 'dark light theme mode colours',
      run: () => toggleNight(),
    };
    const source: Command = {
      id: 'source',
      label: 'Open the source code',
      group: 'Page',
      keywords: 'github repo',
      run: () => window.open(SOURCE_URL, '_blank', 'noopener'),
    };
    if (flow.step !== 'upload') {
      return [
        { id: 'restart', label: 'Check another statement', group: 'Actions', keywords: 'new upload restart', run: flow.restart },
        { id: 'back', label: BACK_LABEL[flow.step], group: 'Actions', keywords: 'previous back', run: goBack },
        ...(flow.step === 'audit'
          ? [{ id: 'findings', label: 'Show what we found', group: 'Results', keywords: 'findings charges', run: () => jumpTo('findings') }]
          : []),
        top,
        theme,
        source,
      ];
    }
    return [
      { id: 'sample-shop', label: 'Try the sample statement', group: 'Actions', keywords: 'demo shop', run: () => flow.openSample('shop') },
      {
        id: 'sample-student',
        label: 'Try the student sample',
        group: 'Actions',
        keywords: 'demo wallet ada',
        run: () => flow.openSample('student'),
      },
      {
        id: 'sample-trader',
        label: 'Try the trader sample',
        group: 'Actions',
        keywords: 'demo excel musa',
        run: () => flow.openSample('trader'),
      },
      {
        id: 'choose',
        label: 'Check my own statement',
        group: 'Actions',
        keywords: 'upload file pdf excel csv',
        run: () => document.querySelector<HTMLButtonElement>('[data-choose-statement]')?.click(),
      },
      ...JUMPS.map((jump) => ({ id: `jump-${jump.id}`, label: jump.label, group: 'Go to', run: () => jumpTo(jump.id) })),
      top,
      theme,
      source,
    ];
  }, [flow.step, flow.restart, flow.openSample, goBack, night, toggleNight]);
  const showRestart = flow.step === 'audit' || flow.step === 'claim';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [flow.step]);

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1200));
    idle(preloadScreens);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-rule bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-[max(1.25rem,env(safe-area-inset-left))] sm:gap-6 sm:px-8 2xl:max-w-[86rem]">
          <div className="flex min-w-0 items-center gap-8">
            <button type="button" onClick={flow.restart} aria-label="Owo Back, start page" className="rounded-[2px]">
              <Logo iconOnTiny />
            </button>
            {flow.step === 'upload' && (
              <nav aria-label="Sections" className="hidden items-center gap-6 text-sm text-ink-soft lg:flex">
                {SECTION_LINKS.map((link) => (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    aria-current={activeSection === link.id ? 'location' : undefined}
                    className={`underline-offset-[6px] transition-colors hover:text-ink ${
                      activeSection === link.id ? 'text-ink underline decoration-flag decoration-2' : ''
                    }`}
                  >
                    {link.label}
                  </a>
                ))}
                <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
                  Source
                  <ExternalIcon />
                </a>
              </nav>
            )}
          </div>
          <div className="flex min-w-0 items-center">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Open the command menu"
              className="mono mr-2 hidden h-9 items-center gap-2 rounded-[3px] border border-rule px-2.5 text-[0.72rem] text-ink-soft transition-colors hover:border-line hover:text-ink xl:inline-flex"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
              </svg>
              {isMac() ? '⌘K' : 'Ctrl K'}
            </button>
            <NightToggle night={night} onToggle={toggleNight} compact={showRestart} />
            {showRestart ? (
              <button type="button" onClick={flow.restart} className={HEADER_ACTION}>
                Check another statement
              </button>
            ) : (
              flow.step === 'upload' && (
                <button type="button" disabled={flow.busy} onClick={() => flow.openSample('shop')} className={HEADER_ACTION}>
                  <svg aria-hidden viewBox="0 0 16 16" className="size-4">
                    <path d="M4 2.5h5.5L12 5v8.5H4z M9.5 2.5V5H12 M6 8h4M6 10.5h4" fill="none" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                  Try the sample
                </button>
              )
            )}
          </div>
        </div>
        {flow.step === 'upload' && <ScrollRuler />}
      </header>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-8 sm:px-8 sm:pt-10 2xl:max-w-[86rem]">
        {flow.step !== 'upload' && (
          <div
            aria-hidden
            className="graph-paper pointer-events-none absolute left-1/2 top-0 -z-10 h-[22rem] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,#000_25%,transparent)]"
          />
        )}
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

        {flow.step !== 'upload' && <TitleBlock key={flow.step} step={flow.step} statement={flow.statement} audit={flow.audit} />}
        <SiteFooter audit={flow.audit} />
      </div>
      <SheetFrame />
      <CommandPalette commands={commands} />
      {flow.step === 'upload' && <BackToTop />}
    </div>
  );
}
