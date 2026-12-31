const key = 'codelobby.notice';

/** A message for the next sign-in page, surviving the redirect there (e.g. "Konto zostało usunięte"). */
export function leaveNotice(text: string) {
  try {
    window.sessionStorage.setItem(key, text);
  } catch {
    // Without storage the message is just not shown.
  }
}

/** The message left for this page, once. */
export function takeNotice() {
  try {
    const text = window.sessionStorage.getItem(key);
    window.sessionStorage.removeItem(key);
    return text;
  } catch {
    return null;
  }
}
