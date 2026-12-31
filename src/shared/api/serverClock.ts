/** How far the server's clock is ahead of this computer's (ms); undefined until it has answered. */
let ahead: number | undefined;

/** Less than this apart they are the same: the header has whole seconds, and the answer took time. */
const same = 2000;

/** Every answer of the server says what time it is there (its Date header). */
export function noteServerTime(header: string | null) {
  const then = header ? Date.parse(header) : NaN;
  if (Number.isNaN(then)) return;
  const now = then + 500 - Date.now();
  if (Math.abs(now - (ahead ?? 0)) > same) ahead = now;
  else ahead ??= 0;
}

/**
 * The time by the server's clock, whatever this computer's says; undefined before its first answer.
 * What ends at a time the server has set (a session) is counted down to by it.
 */
export function serverTime() {
  return ahead === undefined ? undefined : Date.now() + ahead;
}
