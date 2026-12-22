import {
  startTransition,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { followScroll } from '../../../shared/pagePlace';
import { afterDark } from '../../dark';
import { whenIdle } from '../../../features/workspace/whenIdle';

/** For how long a mouse that never rests can put heavy work off (ms). */
const movesMs = 4000;

/** By then the home page has come in (Night.tsx). */
const entranceMs = 2000;

/**
 * Calls once nobody has done anything with the page for `stillMs`: not scrolled, pressed, dragged,
 * touched or typed. A button or a finger kept down holds it up however still it is held. So does a moving
 * mouse, often on its way to a click, but only for a while: one that never rests would keep it waiting for
 * ever. Heavy work starts then, so it is never felt in the middle of a move.
 */
export function whenCalm(calmed: () => void, stillMs: number, notBefore = 0) {
  let timer = 0;
  let held = false;
  const movesUntil = performance.now() + movesMs;
  const moves = () => {
    if (performance.now() < movesUntil) wait();
  };
  const wait = () => {
    window.clearTimeout(timer);
    if (held) return;
    timer = window.setTimeout(
      () => {
        stop();
        calmed();
      },
      Math.max(stillMs, notBefore - performance.now()),
    );
  };
  const hold = ({ type }: Event) => {
    held = type === 'pointerdown';
    wait();
  };
  const doings = ['wheel', 'touchmove', 'keydown'] as const;
  const holds = ['pointerdown', 'pointerup', 'pointercancel'] as const;
  const quietly = { passive: true, capture: true };
  const stop = () => {
    window.clearTimeout(timer);
    window.removeEventListener('scroll', wait);
    window.removeEventListener('pointermove', moves, quietly);
    for (const type of doings) window.removeEventListener(type, wait, quietly);
    for (const type of holds) window.removeEventListener(type, hold, quietly);
  };
  wait();
  window.addEventListener('scroll', wait, { passive: true });
  window.addEventListener('pointermove', moves, quietly);
  for (const type of doings) window.addEventListener(type, wait, quietly);
  for (const type of holds) window.addEventListener(type, hold, quietly);
  return stop;
}

/** The next calm moment, between two pieces of one heavy work. */
export const calm = (stillMs = 120) =>
  new Promise<void>((go) => {
    whenCalm(go, stillMs);
  });

/**
 * True once `wanted` and the page has stood still for a moment: heavy work asked for by the
 * scroll itself (making the editor) waits, so it never stops the scrolling. Nor the page's
 * entrance: on a tall screen the editor is wanted at once.
 */
export function useAtRest(wanted: boolean, stillMs = 220) {
  const [rested, setRested] = useState(false);
  const arrived = useRef(0);
  useEffect(() => {
    arrived.current = performance.now();
  }, []);
  useEffect(() => {
    if (!wanted || rested) return;
    return whenCalm(
      () => setRested(true),
      stillMs,
      arrived.current + entranceMs,
    );
  }, [wanted, rested, stillMs]);
  return rested;
}

/** By then the page come to from another one stands (home.css: data-entering). */
const enteredMs = 1100;

/**
 * `entering` while the page comes in from another one; it always runs to its end, as cut short it jumps.
 * `holds` for as long, but one who starts scrolling, presses or types is not kept waiting for what is
 * still to come; `gently` until then.
 */
export function useEntrance(comes: boolean) {
  const [entering, setEntering] = useState(comes);
  const [gently, setGently] = useState(comes);
  useEffect(() => {
    if (!entering) return;
    let timer = 0;
    // It is built in the dark, and only then comes in.
    const notYet = afterDark((ahead) => {
      timer = window.setTimeout(() => setEntering(false), enteredMs - ahead);
    });
    return () => {
      notYet();
      window.clearTimeout(timer);
    };
  }, [entering]);
  useEffect(() => {
    if (!gently) return;
    const go = () => setGently(false);
    const doings = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
    for (const type of doings)
      window.addEventListener(type, go, { passive: true });
    return () => {
      for (const type of doings) window.removeEventListener(type, go);
    };
  }, [gently]);
  return { entering, holds: entering && gently, gently };
}

/** The page has stood for so long: a glide to a section is over (ms). */
const landedMs = 160;

/**
 * True for as long as `wanted`, but from the moment the page stands: what begins at the sight of something
 * waits for the glide that brings it, and is not stopped by the page being moved later.
 */
export function useOnceLanded(wanted: boolean) {
  const [landed, setLanded] = useState(false);
  const moved = useRef(-Infinity);
  useEffect(
    () =>
      followScroll(() => {
        moved.current = performance.now();
      }),
    [],
  );
  if (!wanted && landed) setLanded(false);
  useEffect(() => {
    if (!wanted) return;
    let timer = 0;
    const look = () => {
      const left = moved.current + landedMs - performance.now();
      if (left > 0) timer = window.setTimeout(look, left);
      else setLanded(true);
    };
    look();
    return () => window.clearTimeout(timer);
  }, [wanted]);
  return wanted && landed;
}

/** How long a part that nobody is on the way to may wait for a free moment (ms). */
const gentlyMs = 500;

/**
 * How many of the page's `count` parts are in it. The first picture is made with only `atOnce` of
 * them, so it comes sooner; then the others come one by one, each after a picture, so no single piece
 * of work holds the page for long. Nor do they come while one page turns into another. In a tab that is
 * not looked at there are no pictures to wait for: there all are made, to be found ready. While it
 * `waits`, none come. `gently`: nobody is on the way to them yet, so each takes a free moment of its own,
 * at the latest after a while.
 */
export function useOneByOne(
  count: number,
  atOnce: number,
  waits = false,
  gently = false,
) {
  const [made, setMade] = useState(atOnce);
  useEffect(() => {
    if (made >= count || (waits && !document.hidden)) return;
    let timer = 0;
    let idle = () => {};
    // In small pieces between the frames of what moves already.
    const softly = () => startTransition(() => setMade(made + 1));
    let frame = window.requestAnimationFrame(function next() {
      if (document.documentElement.classList.contains('page-transition'))
        frame = window.requestAnimationFrame(next);
      else if (gently) idle = whenIdle(softly, gentlyMs);
      else timer = window.setTimeout(() => setMade(made + 1));
    });
    const unseen = () => {
      if (document.hidden) setMade(count);
    };
    unseen();
    document.addEventListener('visibilitychange', unseen);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      idle();
      document.removeEventListener('visibilitychange', unseen);
    };
  }, [made, count, waits, gently]);
  return made;
}

/** The person asked their system for less motion. */
export function wantsStill() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Whether the element is on screen: at least `share` of it, or, with a margin, near it. Without
 * IntersectionObserver never (nothing plays by itself). With `once` it stays true from then on, with
 * `keep` until less than that share is left: a small move of the page does not take it back.
 * Nothing is on screen in a tab that is not looked at: what plays by itself waits there.
 */
export function useOnScreen<T extends Element>({
  share = 0,
  keep = share,
  margin = '0px',
  once = false,
}: {
  share?: number;
  keep?: number;
  margin?: string;
  once?: boolean;
} = {}) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries.at(-1);
        const now = last?.isIntersecting ?? false;
        setSeen((before) =>
          now && keep < share
            ? last!.intersectionRatio >= (before ? keep : share)
            : now,
        );
        if (now && once) observer.disconnect();
      },
      {
        threshold: keep < share ? [keep, share] : share,
        rootMargin: margin,
      },
    );
    observer.observe(element);
    // Observed anew, it says at once how things are.
    const looked = () => {
      observer.disconnect();
      if (document.hidden) setSeen(false);
      else observer.observe(element);
    };
    if (!once) document.addEventListener('visibilitychange', looked);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', looked);
    };
  }, [share, keep, margin, once]);
  return [ref, seen] as const;
}

/** Milliseconds after which a thing of the film comes in (films.css). */
export const at = (ms: number) => ({ '--at': `${ms}ms` }) as CSSProperties;

/** Where a screen of the film stands: still to come, gone, or (undefined) in sight. */
export const away = (step: number, from: number, to = Infinity) =>
  step < from ? 'after' : step >= to ? 'before' : undefined;
