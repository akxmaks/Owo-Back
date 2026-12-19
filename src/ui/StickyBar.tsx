import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';

export function StickyBar({ show = true, children }: { show?: boolean; children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="h-24 lg:hidden" />
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ y: '110%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_30px_-18px_rgb(30_22_90/0.35)] backdrop-blur lg:hidden"
          >
            <div className="mx-auto flex max-w-3xl items-center gap-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
