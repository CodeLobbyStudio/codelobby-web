/**
 * A line for the category an operation's screen goes back to ("Hasło zostało zmienione…"). The
 * screen goes back in the history, so the line cannot travel in the location's state.
 */
let pending: string | null = null;

export function leaveProfileNotice(text: string) {
  pending = text;
}

/** The line left for the page, without taking it (StrictMode reads twice). */
export function peekProfileNotice() {
  return pending;
}

export function clearProfileNotice() {
  pending = null;
}
