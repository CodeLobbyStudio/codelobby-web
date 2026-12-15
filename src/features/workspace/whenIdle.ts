/**
 * Runs work in the page's next free moment (requestIdleCallback), at the latest after timeout:
 * slow work that nothing waits for (getting the code editor ready ahead, taking one down)
 * does not hold the frames of what the person is doing. Free means that nothing on the page is
 * moving just then, and no page is being changed (that one is waited out, whatever the timeout).
 */
export function whenIdle(work: () => void, timeout = 1500) {
  const asked = performance.now();
  let cancel = () => {};
  const later = (step: () => void, ms: number) => {
    const id = window.setTimeout(step, ms);
    cancel = () => window.clearTimeout(id);
  };
  const run = (free?: IdleDeadline) => {
    // A page is changing: its frames come first, however long that takes.
    if (document.documentElement.classList.contains('page-transition'))
      later(ask, 120);
    // A gap between two frames of something moving is no free moment for work of this size.
    else if (
      free &&
      !free.didTimeout &&
      performance.now() - asked <= timeout &&
      free.timeRemaining() < roomMs
    )
      ask();
    else work();
  };
  function ask() {
    if (typeof window.requestIdleCallback !== 'function') {
      later(() => run(), 200);
      return;
    }
    const id = window.requestIdleCallback(run, { timeout });
    cancel = () => window.cancelIdleCallback(id);
  }
  ask();
  return () => cancel();
}

/**
 * How much of a free moment the work asks for, in ms: the browser offers up to 50 when nothing
 * moves, and only what is left of a frame while something does.
 */
const roomMs = 30;

/** When the person last clicked, typed, scrolled or touched (watched once per page). */
let lastInput = -Infinity;
let lastKey = -Infinity;
let lastMove = -Infinity;
let watching = false;
function watchInput() {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  const note = () => {
    lastInput = performance.now();
  };
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart'])
    window.addEventListener(type, note, { capture: true, passive: true });
  window.addEventListener(
    'pointermove',
    () => {
      lastMove = performance.now();
    },
    { capture: true, passive: true },
  );
  // The page still runs after the finger has left it, or goes to a section by itself.
  document.addEventListener('scroll', note, { passive: true });
  window.addEventListener(
    'keydown',
    () => {
      lastKey = performance.now();
    },
    { capture: true, passive: true },
  );
}

/** How long the person has to be still before background work starts. */
const quietMs = 600;
/** After a key longer: someone writing stops between words for a second and more. */
const quietKeyMs = 1500;
/** A moving mouse is often on its way to a click; one that never rests is not waited for longer than this. */
const quietMoveMs = 250;
const movesMs = 4000;

/**
 * Like whenIdle, but not before `delay` ms have passed and not while the person is busy (a
 * click or a scroll in the last 0.6 s puts it off, a key in the last 1.5 s, a moving mouse for a
 * while): work started as a
 * page or a step opens waits for its entrance to finish, and work in the background never meets
 * a click or a word being typed (a free moment comes between frames and between clicks, and long
 * work there would hold them).
 */
export function whenSettled(work: () => void, delay = 900, timeout = 1500) {
  watchInput();
  let cancel = () => {};
  let timer = 0;
  const movesUntil = performance.now() + delay + movesMs;
  const arm = (wait: number) => {
    timer = window.setTimeout(() => {
      const now = performance.now();
      const busy = Math.max(
        quietMs - (now - lastInput),
        quietKeyMs - (now - lastKey),
        now < movesUntil ? quietMoveMs - (now - lastMove) : 0,
      );
      if (busy > 0) {
        arm(busy);
        return;
      }
      cancel = whenIdle(work, timeout);
    }, wait);
  };
  arm(delay);
  return () => {
    window.clearTimeout(timer);
    cancel();
  };
}
