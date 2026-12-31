import { useEffect, useState } from 'react';

/**
 * Seconds left until the given moment (ms); 0 once it passed. It is counted from the clock, not
 * from ticks: each update comes when the shown number really changes, and coming back to a tab
 * whose timers the browser slowed down shows the right number at once.
 *
 * `since` is when the waiting began (ms, taken then): the time is never earlier than that, so a
 * new wait right after a long pause starts from its full length, not from a stale clock.
 */
export function useCountdown(until: number, since = 0) {
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((until - Math.max(now, since)) / 1000));
  useEffect(() => {
    if (left <= 0) return;
    const remaining = until - Date.now();
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, remaining % 1000 || 1000) + 5,
    );
    const onVisible = () => {
      if (document.visibilityState === 'visible') setNow(Date.now());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [left, now, until]);
  return left;
}
