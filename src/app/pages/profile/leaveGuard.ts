import { useEffect, useRef, useState } from 'react';
import { isPlainClick } from '../../pageTransition';
import { LOGOUT_PATH } from '../../../features/auth/logoutScreen';

/**
 * Changes not saved yet: closing or reloading the tab asks the browser's own question, and a link
 * to another page of the app (the side navigation, the header, the footer) waits for an answer in
 * the page's own dialog. "Wyloguj się" goes ahead: that screen keeps this page, covered, as it is.
 * `leave` follows the very link that was held (its state and its page transition too).
 */
export function useLeaveGuard(dirty: boolean) {
  const [held, setHeld] = useState<HTMLAnchorElement | null>(null);
  const passing = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (passing.current || !isPlainClick(event)) return;
      // Under „Wylogować się?” this page is covered: its question could not be seen or answered.
      if (document.querySelector('[data-covered]')) return;
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest('a[href]');
      if (!(link instanceof HTMLAnchorElement)) return;
      if (
        (link.target && link.target !== '_self') ||
        link.hasAttribute('download')
      )
        return;
      const url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname ||
        url.pathname === LOGOUT_PATH
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      setHeld(link);
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty]);

  return {
    asking: held !== null,
    stay: () => setHeld(null),
    leave: () => {
      const link = held;
      setHeld(null);
      if (!link) return;
      passing.current = true;
      link.click();
      passing.current = false;
    },
  };
}
