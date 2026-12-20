/**
 * Where each entry of the browser's history was scrolled when it was left. The browser's own
 * restoring is off (RouteEffects), so its back and forward take the place from here. In this page's
 * memory only: after a reload a page opens at its top.
 */
const places = new Map<string, number>();

/** The pages whole from their first picture; the others wait for data and open at their top. */
const whole =
  /^\/(?:(?:regulamin|polityka-prywatnosci|kontakt|dla-prowadzacych|jak-mierzymy-szybkosc|dowod-uczciwosci)\/?)?$/;

export function notePlace(key: string, top: number) {
  places.set(key, top);
}

/** Whether it is gone back to at a noted place, its very top included. */
export function wasKept(
  { pathname, key }: { pathname: string; key: string },
  byHistory: boolean,
) {
  return byHistory && whole.test(pathname) && places.has(key);
}

/** Where the page gone back (or forward) to was left; 0 for its top and for every other way in. */
export function keptPlace(
  { pathname, key }: { pathname: string; key: string },
  byHistory: boolean,
) {
  return byHistory && whole.test(pathname) ? (places.get(key) ?? 0) : 0;
}
