import { useEffect, useState } from 'react';

/** What takes less than this (ms) is over before a white panel could unfold and be read. */
const slowMs = 500;

/**
 * Whether something being waited for has turned out to be slow. A screen that only says „Łączymy się z Google…”
 * is shown from then on: before, it opened and was gone at once, a flash on the way from the provider.
 */
export function useSlow(waiting: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting || slow) return;
    const timer = window.setTimeout(() => setSlow(true), slowMs);
    return () => window.clearTimeout(timer);
  }, [waiting, slow]);
  return slow;
}
