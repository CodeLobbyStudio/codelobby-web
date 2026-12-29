import { whenSettled } from '../features/workspace/whenIdle';
import { duskAhead, duskPicture } from './pages/home/painted';

/** The home page has been here, or got ready: once for the whole visit. */
let ready = false;

/** The home page is on screen: nothing is left to get ready. */
export const homeSeen = () => {
  ready = true;
};

/** Somebody saves data, or has a network too slow to fetch what may not be needed. */
export function sparing() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return (
    !!connection &&
    (!!connection.saveData || /2g/.test(connection.effectiveType ?? ''))
  );
}

/** A link to the home page is about to be clicked (the pointer or the focus is on it, a finger comes down). */
export function towardsHome({ target }: Event) {
  const link = target instanceof Element ? target.closest('a') : null;
  if (link?.pathname === '/' && link.origin === window.location.origin)
    duskAhead();
}

/**
 * Gets the home page's writing ready on another page. The first time a browser lays out words in some size and
 * weight it has to work each of them out, and the home page has more of those than any other: a sixth of a
 * second in one piece on a slow phone, just as the page was coming in. Here its own words (scripts/homeAhead.ts)
 * are laid out once out of sight, a part at a time, while the person is still. What they come to is kept by
 * the browser; the parts are taken out again. Gives back what stops it.
 */
export function homeAhead(delay: number) {
  if (ready || typeof window.requestIdleCallback !== 'function')
    return undefined;
  let box: HTMLElement | undefined;
  let stopped = false;
  let cancel = whenSettled(() => {
    if (sparing()) return;
    duskAhead();
    void import('virtual:home-ahead').then(
      ({ default: [frame, ...parts] }) => {
        if (stopped || !parts.length) return;
        box = document.createElement('div');
        box.setAttribute('aria-hidden', 'true');
        box.setAttribute('inert', '');
        // As wide as the page, so that the lines break where they will. All but clear, not hidden: what cannot
        // be seen at all is not drawn, and the graphics card is to make here what it needs to draw it.
        box.style.cssText =
          'position:fixed;inset:0;overflow:hidden;contain:strict;pointer-events:none;will-change:opacity;opacity:0.003';
        const page = document.createElement('div');
        page.className = frame;
        box.append(page);
        document.body.append(box);
        let dusked = false;
        const next = () => {
          const part = parts.shift();
          page.innerHTML = part ?? '';
          if (part) {
            if (!dusked) page.firstElementChild?.append(duskPicture());
            dusked = true;
            // Laid out now, in the moment that was free.
            void page.offsetHeight;
            cancel = whenSettled(next, 0);
            return;
          }
          box?.remove();
          ready = true;
        };
        next();
      },
      () => undefined,
    );
  }, delay);
  return () => {
    stopped = true;
    cancel();
    box?.remove();
  };
}
