import { useEffect, useState } from 'react';

/**
 * A part of the page whose code is fetched on its own, for a page that must stand without it: code
 * that did not come (the connection dropped, a new version replaced the file) is asked for again,
 * at longer and longer waits and at once when the connection is back. (With `lazy` one missing file
 * would take the whole page down.)
 */
export function usePatientImport<T>(load: () => Promise<T>, wanted: boolean) {
  const [here, setHere] = useState<{ code: T }>();
  const [failed, setFailed] = useState(false);
  const asks = wanted && !here;
  useEffect(() => {
    if (!asks) return;
    let wait = 2000;
    let timer = 0;
    let gone = false;
    const ask = () => {
      window.clearTimeout(timer);
      load().then(
        (code) => {
          if (!gone) setHere({ code });
        },
        () => {
          if (gone) return;
          setFailed(true);
          timer = window.setTimeout(ask, wait);
          wait = Math.min(wait * 2, 30_000);
        },
      );
    };
    ask();
    window.addEventListener('online', ask);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      window.removeEventListener('online', ask);
    };
  }, [asks, load]);
  return { code: here?.code, failed };
}
