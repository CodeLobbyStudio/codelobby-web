import { createContext, useContext, useSyncExternalStore } from 'react';

/**
 * Space under the account sidebar navigation. A page can show something there
 * (the task creator puts its save button there) with a portal.
 */
export const AccountSidebarSlot = createContext<HTMLElement | null>(null);

// The sidebar stands beside the content above this width (see styles.css).
const besideContent = '(min-width: 44.001rem)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.(besideContent);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

function snapshot() {
  return window.matchMedia?.(besideContent).matches ?? false;
}

/** The slot, while the sidebar stands beside the page; otherwise null. */
export function useAccountSidebarSlot() {
  const slot = useContext(AccountSidebarSlot);
  const beside = useSyncExternalStore(subscribe, snapshot, () => false);
  return beside ? slot : null;
}
