import { useEffect, useRef } from 'react';
import { session } from '../../../features/auth/session';

/**
 * Back on this tab, the account as the server has it now: links from e-mails (a password set, an
 * address changed) open in another one, and nothing else would tell this page. Not while a
 * request of the page's own is on its way (`busy`); when it fails, what is known stays.
 */
export function useFreshAccount(busy = false) {
  const working = useRef(busy);
  useEffect(() => {
    working.current = busy;
  });
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === 'visible' && !working.current)
        void session.reload().catch(() => {});
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);
}
