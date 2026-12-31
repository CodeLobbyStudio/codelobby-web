/** "za 40 s", "za 12 min", "za 11 godzin" (a server's Retry-After), or "za chwilę" when it did not say. */
export function later(ms: number | undefined) {
  if (!ms) return 'za chwilę';
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 90) return `za ${seconds} s`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 100) return `za ${minutes} min`;
  const hours = Math.ceil(minutes / 60);
  return `za ${hours} ${/(?:^|[^1])[2-4]$/.test(String(hours)) ? 'godziny' : 'godzin'}`;
}

/** When the next message may go: the limit is counted over a day from the first one. */
export function nextMessage(ms: number | undefined, what = 'Następną') {
  return ms
    ? `${what} wyślemy najwcześniej ${later(ms)}.`
    : 'Limit obejmuje ostatnie 24 godziny, więc spróbuj ponownie później.';
}
