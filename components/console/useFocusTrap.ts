import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Modal-dialog accessibility for a container: on mount, remembers the trigger and
 * moves focus inside; while open, Tab/Shift+Tab cycle within, Escape closes; on
 * unmount, focus returns to the trigger. Returns a ref to spread on the dialog.
 */
export function useFocusTrap<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const trigger = document.activeElement as HTMLElement | null;

    const items = () => Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
    // An element marked data-autofocus takes first focus; otherwise the first focusable one.
    (node.querySelector<HTMLElement>('[data-autofocus]') ?? items()[0] ?? node).focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = items();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      const activeInside = node.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !activeInside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      trigger?.focus?.();
    };
  }, []);

  return ref;
}
