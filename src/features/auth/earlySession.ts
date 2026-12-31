/*
 * The session's renewal asked for before the site's code has come.
 *
 * Every page opened by somebody signed in waits for one answer first: a new access token for the
 * session cookie. Asked for by the site's code, the question set off only once that code (some 160 KB)
 * had come and run. Now a few lines put at the top of the page (scripts/earlySession.ts) ask the very
 * same question at once, beside the code's download, and leave the answer on its way here; the site's
 * first renewal takes it instead of asking again (http.ts: postSession). Nothing else changes: the
 * same request, read by the same code, and asked only where a session was opened (the flag).
 */

/** Says in localStorage that a session was opened in this browser (session.ts). */
export const sessionFlagKey = 'codelobby.session';
/** The renewal's address under the API. */
export const refreshPath = '/auth/refresh';
/** Where the page's first lines leave the answer on its way. */
export const earlySessionName = '__codelobbySession';
/** Past this the answer is left alone: it belongs to the page's opening, not to a later renewal (ms). */
const freshMs = 20_000;

/** The answer on its way, once: whoever asks next asks the server. */
export function takeEarlySession(): Promise<Response> | undefined {
  // The page itself (written this way so the build, which has no page, can read this file too).
  const page = globalThis as unknown as Record<string, unknown>;
  const early = page[earlySessionName];
  if (early === undefined) return undefined;
  delete page[earlySessionName];
  return early instanceof Promise && performance.now() < freshMs
    ? (early as Promise<Response>)
    : undefined;
}

/**
 * The lines themselves, for the address the API has in this build. Plain old script: it runs in
 * every browser the moment it has come, and a failure of its own leaves the page as it was.
 */
export function earlySessionSource(apiBase: string) {
  const address = JSON.stringify(apiBase.replace(/\/$/, '') + refreshPath);
  return (
    `(function(){try{if(localStorage.getItem(${JSON.stringify(sessionFlagKey)})!=="1")return;` +
    `var a=fetch(${address},{method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},body:"{}",credentials:"same-origin"});` +
    // Nobody may come for it (the code did not load): no complaint in the console then.
    `a.catch(function(){});window[${JSON.stringify(earlySessionName)}]=a}catch(e){}})();\n`
  );
}
