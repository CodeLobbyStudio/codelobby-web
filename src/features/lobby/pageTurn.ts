import { useCallback, useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/**
 * A list turned page by page is made anew for each page, and the button just pressed goes with it.
 * This remembers the press over that: the new list takes the focus to where one is among the pages
 * („Strona 2 z 3”, read out), right between „Poprzednie” and „Następne”.
 */
export function usePageTurn(setPage: (page: number) => void) {
  const turned = useRef(false);
  const turn = useCallback(
    (page: number) => {
      turned.current = true;
      setPage(page);
    },
    [setPage],
  );
  return { turned, turn };
}

export type PageTurned = RefObject<boolean>;

/** For the place that says which page it is, once that page is there. */
export function useTurnedTo(turned: PageTurned | undefined, ready: boolean) {
  const place = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!ready || !turned?.current) return;
    turned.current = false;
    // Gone on to something else meanwhile: it stays there. (The button pressed may have stayed too.)
    const at = document.activeElement;
    const pages = place.current?.parentElement;
    if (at && at !== document.body && !pages?.contains(at)) return;
    place.current?.focus({ preventScroll: true });
  }, [turned, ready]);
  return place;
}

/** After coming back to a list: the row's link has the focus, so Tab goes on from there. */
export function focusOnRow(link: HTMLElement | null | undefined) {
  const at = document.activeElement;
  if (!at || at === document.body || at.id === 'main')
    link?.focus({ preventScroll: true });
}
