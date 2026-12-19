import { useCallback, useEffect, useRef } from 'react';
import type { Step } from './useAuditFlow.ts';

interface Entry {
  step: Step;
  index: number;
}

const PREVIOUS: Record<Step, Step> = { upload: 'upload', mapping: 'upload', audit: 'mapping', claim: 'audit' };

export const BACK_LABEL: Record<Step, string> = {
  upload: 'Back',
  mapping: 'Back to your statement',
  audit: 'Back to the columns',
  claim: 'Back to the results',
};

function readEntry(): Entry | null {
  const state = window.history.state as Partial<Entry> | null;
  return state && state.step && typeof state.index === 'number' ? { step: state.step, index: state.index } : null;
}

function urlWithoutHash(): string {
  return window.location.pathname + window.location.search;
}

export function useStepHistory(step: Step, showStep: (target: Step) => Step) {
  const current = useRef(step);
  const index = useRef(0);
  const goingBack = useRef(false);

  useEffect(() => {
    current.current = step;
  }, [step]);

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const entry = readEntry();
    if (entry) index.current = entry.index;
    else window.history.replaceState({ step: current.current, index: 0 }, '', window.location.href);
  }, []);

  useEffect(() => {
    const entry = readEntry();
    if (entry?.step === step) return;
    index.current = (entry?.index ?? index.current) + 1;
    window.history.pushState({ step, index: index.current }, '', urlWithoutHash());
  }, [step]);

  useEffect(() => {
    const onPop = () => {
      const entry = readEntry();
      if (!entry) {
        index.current += 1;
        window.history.replaceState({ step: current.current, index: index.current }, '', window.location.href);
        return;
      }
      index.current = entry.index;
      if (goingBack.current && entry.step === current.current) {
        if (entry.index > 0) {
          window.history.back();
          return;
        }
        goingBack.current = false;
        showStep(PREVIOUS[current.current]);
        return;
      }
      goingBack.current = false;
      const shown = showStep(entry.step);
      if (shown !== entry.step) window.history.replaceState({ step: shown, index: entry.index }, '', window.location.href);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [showStep]);

  return useCallback(() => {
    const entry = readEntry();
    if (entry && entry.index > 0) {
      goingBack.current = true;
      window.history.back();
    } else {
      showStep(PREVIOUS[step]);
    }
  }, [step, showStep]);
}
