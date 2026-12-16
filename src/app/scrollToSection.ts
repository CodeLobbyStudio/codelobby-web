import { inDark } from './dark';
import { scrollBegan } from './wheel';

/** The id an address names (/regulamin#konto); none when its end was cut off (#100%). */
export function anchorOf(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

/** The scroll position at which the section rests in view. */
export function sectionScrollTop(section: HTMLElement, centered: boolean) {
  const rect = section.getBoundingClientRect();
  const padding =
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) ||
    0;
  const offset = centered
    ? Math.max(padding, (window.innerHeight - rect.height) / 2)
    : padding;
  const limit = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  return Math.min(limit, Math.max(0, window.scrollY + rect.top - offset));
}

/** From one section to another, or to the page's top: the longer the way, the longer it takes (ms). */
function glideMs(distance: number) {
  return Math.min(900, 460 + Math.abs(distance) / 5);
}

/** Explicit navigation animation, including browsers with native smooth scrolling disabled. */
export function scrollToSection(section: HTMLElement, centered: boolean) {
  const top = sectionScrollTop(section, centered);
  return animateScroll(top, glideMs(top - window.scrollY));
}

/** Back to the top of the page, gliding (at once for people who asked for less motion). */
export function scrollToTop() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => {};
  }
  return animateScroll(0, glideMs(window.scrollY));
}

/**
 * Glides to a scroll position (at once for people who asked for less motion); longer ways take a
 * little longer, never more than 0.7 s. `onEnd` hears when the page stops: there, or wherever the
 * person's own scrolling took over. Returns a function that stops the glide.
 */
export function glideTo(top: number, onEnd?: () => void) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top, behavior: 'instant' });
    onEnd?.();
    return () => {};
  }
  const distance = Math.abs(top - window.scrollY);
  return animateScroll(top, Math.min(700, 300 + distance / 10), onEnd);
}

/**
 * Gives the focus to what the person has to see (a message, a field that lacks something) and glides
 * to it when it is out of sight: to the middle of the window, as the browser itself does. The
 * browser's own glide would stop at the last turns of a wheel let go of before the click.
 */
export function focusInView(element: HTMLElement | null) {
  if (!element) return;
  element.focus({ preventScroll: true });
  const { top, bottom, height } = element.getBoundingClientRect();
  const bar =
    document.querySelector('.site-header--sticky')?.getBoundingClientRect()
      .bottom ?? 0;
  if (top >= bar && bottom <= window.innerHeight) return;
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  const middle = window.scrollY + top - (window.innerHeight - height) / 2;
  glideTo(Math.max(0, Math.min(limit, middle)));
}

/** When the glide running now (or just over) set off. */
let gliding: number | undefined;
/** Stops the glide running now. */
let stopRunning: (() => void) | undefined;
/** Where the glide running now has the page at a moment (as performance.now() tells it). */
let placeAt: ((moment: number) => number) | undefined;

/**
 * Where the page will stand in so many milliseconds, while it glides: what changes with it can set
 * off in time to be there together with it. Otherwise nobody knows.
 */
export function glideAhead(ms: number) {
  return placeAt?.(performance.now() + ms);
}

/**
 * The way a glide goes: it sets off softly and has a long, quiet end. Ease in and out alike, it ran
 * through the middle of the page half as fast again, and stopped while the header was still turning.
 */
export function glideEase(progress: number) {
  return 1 - (1 - progress ** 1.6) ** 4;
}

/** The page is changed or put elsewhere: a glide still running would go on moving it. */
export function stopGlide() {
  stopRunning?.();
}

/** How long after a glide the wheel may still run down from before it (ms). */
const runDownMs = 800;

/** The page glides, and the wheel is only running down from a scroll begun before that. */
export function glideGoesOn() {
  return gliding !== undefined && scrollBegan() < gliding;
}

/**
 * Scrolls to target frame by frame (glideEase), so it looks the same in every browser;
 * the person's own scrolling (wheel, touch, keys) takes over at once. Not what is left of a scroll
 * made before the click (a touchpad let go of): that would leave the page half way.
 */
function animateScroll(target: number, duration: number, onEnd?: () => void) {
  let start = window.scrollY;
  let frame = 0;
  let started: number | undefined;
  let ended = false;
  stopGlide();
  const since = performance.now();
  gliding = since;
  stopRunning = cancel;
  placeAt = place;

  function onWheel(event: WheelEvent) {
    if (!glideGoesOn()) cancel();
    else if (event.cancelable) event.preventDefault();
  }
  function letWheel() {
    if (gliding === since) gliding = undefined;
    if (stopRunning === cancel) stopRunning = undefined;
    window.removeEventListener('wheel', onWheel);
  }
  function cancel() {
    letWheel();
    stop();
  }
  function stop() {
    window.cancelAnimationFrame(frame);
    if (placeAt === place) placeAt = undefined;
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', cancel);
    if (ended) return;
    ended = true;
    onEnd?.();
  }
  function onKey(event: KeyboardEvent) {
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
        ' ',
        'Tab',
        'Escape',
      ].includes(event.key)
    )
      cancel();
  }
  function place(moment: number) {
    const gone = (moment - (started ?? performance.now())) / duration;
    return start + (target - start) * glideEase(Math.min(1, Math.max(0, gone)));
  }
  function step(timestamp: number) {
    // It is seen from its first step: a page come to through the dark waits for the light. Where it is going
    // is known already (glideAhead), so the header has the look of that place.
    if (started === undefined && inDark()) {
      frame = window.requestAnimationFrame(step);
      return;
    }
    if (started === undefined) {
      started = timestamp;
      // The wheel may have moved the page on since the click.
      start = window.scrollY;
    }
    window.scrollTo({ top: place(timestamp), behavior: 'instant' });
    if (timestamp - started < duration) {
      frame = window.requestAnimationFrame(step);
      return;
    }
    stop();
    // There: what is left of the scroll made before the click does not push the page on.
    if (glideGoesOn()) window.setTimeout(letWheel, runDownMs);
    else letWheel();
  }

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', cancel, { passive: true });
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', cancel);
  frame = window.requestAnimationFrame(step);
  return cancel;
}
