'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from '@/lib/icons';
import { useFocusTrap } from '@/components/console/useFocusTrap';

/** Stops the page behind an overlay from scrolling while it is open. */
export function useScrollLock() {
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);
}

/**
 * A panel that slides up from the bottom, within thumb reach. Mount it only
 * while open. It renders on the body, clear of the top bar's stacking context.
 */
export function Sheet({
  title,
  action,
  onClose,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useFocusTrap<HTMLDivElement>(onClose);
  useScrollLock();
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet-in relative flex max-h-[85dvh] flex-col rounded-t-2xl bg-card"
      >
        <div className="flex shrink-0 items-center gap-3 border-b py-2 pl-5 pr-2">
          <p tabIndex={-1} data-autofocus className="flex-1 font-semibold outline-none">{title}</p>
          {action}
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-black/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
