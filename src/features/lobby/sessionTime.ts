import { useEffect, useState } from 'react';
import { serverTime } from '../../shared/api/serverClock';

/** By the server's clock, which set the session's end; by this computer's before it has answered. */
const timeNow = () => serverTime() ?? Date.now();

/**
 * Now, every so often (the session's clock: minutes are enough, no ticking seconds), and at once when what
 * is counted to (`until`) changes: a time added counts from this moment, not from the last look.
 */
function useNow(every: number, until: unknown) {
  const [now, setNow] = useState(timeNow);
  useEffect(() => {
    const look = () => setNow(timeNow());
    const first = window.setTimeout(look);
    const timer = window.setInterval(look, every);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [every, until]);
  return now;
}

/** How long a running session goes on: until when, the time left and its share of the whole. */
export function useSessionTime(
  endsAt: string | null | undefined,
  durationMinutes: number,
) {
  const now = useNow(15_000, endsAt);
  const end = endsAt ? new Date(endsAt).getTime() : undefined;
  // Never more than the whole: the two clocks may differ by a second or so just after the start.
  const whole = durationMinutes * 60_000;
  const left =
    end === undefined ? undefined : Math.min(whole, Math.max(0, end - now));
  return {
    end,
    left,
    minutes: left === undefined ? undefined : Math.ceil(left / 60_000),
    share: left === undefined ? 1 : left / whole,
  };
}

/** „14:05”. */
export function clockTime(moment: number) {
  return new Date(moment).toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
