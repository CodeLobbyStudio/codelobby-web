/** The way in to any page is over by then (ms). */
const entranceMs = 1100;
/** This long without scrolling, typing or the pointer moving the page is at rest (ms). */
const restMs = 250;

/** The graphics card has the blur ready: nothing more to wait for, on any page. */
let ready = false;

/**
 * The faint blur of the pages (styles.css) comes the first time only once the page stands still.
 * The graphics card gets it ready then for some 0.2–0.4 s, once a visit, and everything that moves
 * waits: coming from the home page, which has no blur, that was the panel just unfolding, or the
 * page being scrolled. Gives back what drops it (the page is left).
 */
export function softAtRest() {
  if (ready) return undefined;
  const page =
    document.querySelector<HTMLElement>('.site-shell--account > main') ??
    document.documentElement;
  if (typeof page.animate !== 'function') return undefined;
  const { filter } = getComputedStyle(page);
  if (!filter || filter === 'none') return undefined;
  const sharp = page.animate(
    { filter: ['none', 'none'] },
    { duration: 1, fill: 'forwards' },
  );
  const signs = [
    'scroll',
    'wheel',
    'touchmove',
    'pointermove',
    'keydown',
  ] as const;
  const options = { passive: true, capture: true };
  let timer = 0;
  const drop = () => {
    window.clearTimeout(timer);
    for (const sign of signs)
      window.removeEventListener(sign, stirred, options);
    sharp.cancel();
  };
  const soften = () => {
    ready = true;
    drop();
  };
  const opened = performance.now();
  function stirred() {
    window.clearTimeout(timer);
    timer = window.setTimeout(
      soften,
      Math.max(restMs, opened + entranceMs - performance.now()),
    );
  }
  for (const sign of signs) window.addEventListener(sign, stirred, options);
  stirred();
  return drop;
}
