/*
 * The dark a page goes into, and the home page comes out of: one plain layer over everything, which only
 * gets more or less clear. The graphics card does that by itself, so the page answers a click with the next
 * frame and goes on fading however busy its own thread is, on a weak phone too. The next page is built in
 * the dark, where nothing moves and so nothing can stand still.
 *
 * View Transitions did the same with pictures of both pages: for as long as the new one was being built (a
 * third of a second on a slow phone) the old one stood frozen, and each frame drew the whole window twice.
 */

/**
 * The old page goes out for so long; the new one comes in slower when it is light, or it would flash. The last
 * tenth of the old one's light goes while the new one is being built: nobody sees that they change.
 */
const outMs = 170;
const builtFromMs = 140;
/** A screen that is dark already, but for its white panel (liftedPanel.ts), and what is built in the dark then. */
const outOfDarkMs = 90;
const inMs = 280;
const inLightMs = 460;
const outEase = 'cubic-bezier(0.4, 0, 0.7, 1)';
const inEase = 'cubic-bezier(0.2, 0.6, 0.3, 1)';
const inLightEase = 'cubic-bezier(0.35, 0, 0.25, 1)';

/**
 * As dark as black to the eye, and yet not quite: what a solid layer covers the browser does not draw, and
 * would only begin to in the first frames of the new page's coming out.
 */
const darkest = 0.998;

let sheet: HTMLElement | undefined;
let moving: Animation | undefined;
/** The last one to have asked for the dark or the light. */
let turn = 0;
let covered = false;
let waiting: ((aheadMs: number) => void)[] = [];

/** What the new page began in the dark is by so much (ms) under way as it is first seen (pageTransition: startAnew). */
export const aheadMs = 140;

/** Whether a page can go through the dark: the browser can move a layer, and nobody asked for less motion. */
export function canGoDark() {
  return (
    typeof document !== 'undefined' &&
    typeof Element.prototype.animate === 'function' &&
    !document.hidden &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Goes on from as dark as it is now. Done after `ms`, or already `before` that. False when another change has
 * taken it over meanwhile.
 */
async function go(to: number, ms: number, easing: string, before = 0) {
  const mine = ++turn;
  if (!sheet) {
    sheet = document.createElement('div');
    sheet.className = 'page-dark';
    sheet.setAttribute('aria-hidden', 'true');
  }
  if (!sheet.isConnected) document.body.append(sheet);
  const from = Number(getComputedStyle(sheet).opacity) || 0;
  moving?.cancel();
  sheet.style.opacity = String(to);
  const left = Math.abs(to - from) / darkest;
  moving = sheet.animate([{ opacity: from }, { opacity: to }], {
    duration: ms * left,
    easing,
  });
  await Promise.race([
    moving.finished.catch(() => undefined),
    // In a tab that is left meanwhile no animation ends.
    new Promise((over) =>
      setTimeout(over, before ? (ms - before) * left : ms + 120),
    ),
  ]);
  return mine === turn;
}

/**
 * Into the dark, from as dark as it is. `under`: the header stands over it, as it looks the same on both pages.
 * `already`: the screen left is dark itself.
 */
export function goDark(under: boolean, already = false) {
  const gone = already
    ? go(darkest, outOfDarkMs, 'linear', 1)
    : go(darkest, outMs, outEase, outMs - builtFromMs);
  sheet!.toggleAttribute('data-under', under);
  covered = true;
  return gone;
}

/** Out of the dark; what waited for it (afterDark) begins with it. */
export async function goLight(light: boolean) {
  covered = false;
  const began = waiting;
  waiting = [];
  for (const begin of began) begin(aheadMs);
  const there = await go(
    0,
    light ? inLightMs : inMs,
    light ? inLightEase : inEase,
  );
  if (there) sheet?.remove();
  return there;
}

/** The page is out of sight just now. */
export const inDark = () => covered;

/** The header turned out to look another way on the new page: it goes through the dark with it. */
export const coverHeader = () => sheet?.removeAttribute('data-under');

/**
 * Calls `begin` as the page comes out of the dark, with how far its entrance is by then; or at once when it is
 * not in it. Gives back what stops it.
 */
export function afterDark(begin: (ahead: number) => void) {
  if (!covered) {
    begin(0);
    return () => undefined;
  }
  waiting.push(begin);
  return () => {
    waiting = waiting.filter((other) => other !== begin);
  };
}
