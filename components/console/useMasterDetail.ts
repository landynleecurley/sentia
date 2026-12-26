import { useLayoutEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { isSinglePane } from '@/lib/viewport';

/**
 * Selection for a list beside its detail, kept in the URL. Below lg the detail
 * takes the whole screen, so opening one adds a history entry: the phone's own
 * back gesture returns to the list, at the row that was tapped.
 */
export function useMasterDetail(param: string) {
  const path = usePathname();
  const value = useSearchParams().get(param);
  const previous = useRef(value);
  const listY = useRef(0);
  const openedHere = useRef(false);

  useLayoutEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    if (!value) openedHere.current = false;
    if (isSinglePane()) window.scrollTo(0, value ? 0 : listY.current);
  }, [value]);

  const select = (next: string) => {
    const url = `${path}?${param}=${encodeURIComponent(next)}`;
    if (!isSinglePane()) return window.history.replaceState(null, '', url);
    listY.current = window.scrollY;
    openedHere.current = true;
    window.history.pushState(null, '', url);
  };
  const back = () => {
    if (openedHere.current) window.history.back();
    else window.history.replaceState(null, '', path);
  };
  return { value, select, back };
}
