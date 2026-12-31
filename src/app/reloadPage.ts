const reloadedKey = 'codelobby.reloaded';
/** Reloaded so lately (ms) and still without its code: another time would not help either. */
const againMs = 30_000;

export function reloadPage() {
  window.location.reload();
}

/**
 * The page's code is not there: most often a new version of the site has come since this tab was opened. Loaded anew,
 * at the address just gone to, the page has it. By itself only once, or without a connection it would go on for ever;
 * says whether it does so now.
 */
export function reloadOnce() {
  if (navigator.onLine === false) return false;
  try {
    const last = Number(sessionStorage.getItem(reloadedKey));
    if (Date.now() - last < againMs) return false;
    sessionStorage.setItem(reloadedKey, String(Date.now()));
  } catch {
    // It could not be told apart from a second time.
    return false;
  }
  reloadPage();
  return true;
}
