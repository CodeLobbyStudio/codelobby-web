import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  canAnimate,
  foldTiming,
  holdFlow,
  keepPlace,
  measureFlow,
  measureFrames,
  moveEdge,
  moveTiming,
  playFlow,
  pullBackOf,
  readEdge,
  stopFrame,
  stopFrames,
  type FlowTops,
  type FrameHeights,
} from './flowMotion';

/** The item of the list with this key (a child with data-motion-id). */
function cardIn(list: HTMLElement | null, key: number) {
  return (
    list?.querySelector<HTMLElement>(`:scope > [data-motion-id="${key}"]`) ??
    null
  );
}

/**
 * What of the content fades as it comes and goes: all of it, or, with a dark window in it
 * (data-disclosure-solid: code), only the rest. Fading on a white card, dark code goes through
 * grey; the card's own edge shows and covers it instead, like a blind.
 */
function fadingParts(body: HTMLElement) {
  const solid = '[data-disclosure-solid]';
  return body.querySelector(`:scope > ${solid}`)
    ? [...body.children].filter((part) => !part.matches(solid))
    : [body];
}

/** Scrolls the page by this much at once; how far it really went. */
function scrollPage(by: number) {
  if (Math.abs(by) < 1) return 0;
  const from = window.scrollY;
  window.scrollTo({ top: from + by, behavior: 'instant' });
  return window.scrollY - from;
}

/**
 * The motion running now, the item's own clip first. away: its content is going; done: it is
 * gone from sight and only waits to be taken off the page.
 */
type Motion = {
  key: number;
  animations: Animation[];
  away: boolean;
  done: boolean;
  /**
   * How far the page was scrolled for it (given back if it is folded before it has opened), or
   * how far the fold has moved everything instead of the scroll, which the shorter page cuts.
   */
  scrolled: number;
  /** Where the page is to stand once the content is gone, for nothing to move once more. */
  place?: number;
};

/**
 * One open item of a ListMotion list at a time. Opening unfolds the item: its bottom edge
 * goes down together with everything below it (the same move as ListMotion), so the new
 * content never shows under what is still sliding. Closing folds it back up the same way.
 * Pressed again on the way, the motion turns back from where it is.
 *
 * Attach listRef to the list. Each item is a child with data-motion-id, and its content
 * that shows and hides carries data-disclosure-body. Keep that content rendered while its
 * item is open or closing.
 */
export function useDisclosureMotion({
  move: unfoldWith = moveTiming,
  fold: foldWith = foldTiming,
  reveal,
}: {
  /** How an item unfolds (and what is below slides down). */
  move?: KeyframeAnimationOptions;
  /** How it folds back. */
  fold?: KeyframeAnimationOptions;
  /**
   * How far the page is to be scrolled for the opened item to be seen (it has its whole height by
   * then). The page is scrolled there at once and all that is on it slides from where it was, in one
   * motion with the unfolding.
   */
  reveal?: (card: HTMLElement) => number;
} = {}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [openKey, setOpenKey] = useState<number>();
  const [closingKey, setClosingKey] = useState<number>();
  /** The item open now, known before the next render. */
  const openNow = useRef<number>(undefined);
  /** Positions before a change, to slide everything from (and the item that opens). */
  const pending = useRef<{
    tops: FlowTops | null;
    frames?: FrameHeights;
    entering?: number;
    /** The page is not to be scrolled for it. */
    stay?: boolean;
  } | null>(null);
  const running = useRef<Motion | null>(null);

  const run = useCallback(
    (key: number, animations: Animation[], away: boolean, scrolled = 0) => {
      const motion: Motion = { key, animations, away, done: false, scrolled };
      running.current = motion;
      animations[0]!.addEventListener('finish', () => {
        const list = listRef.current;
        if (running.current !== motion || !list) return;
        if (!motion.away) {
          running.current = null;
          for (const animation of animations) animation.cancel();
          const card = cardIn(list, key);
          if (card) stopFrame(card);
          stopFrames(list);
          return;
        }
        motion.done = true;
        // From where the page is by now: it may have been scrolled meanwhile. Reckoned from where it
        // was at the click, all of it would slide once more under the person's eyes.
        motion.place = Math.max(0, window.scrollY - motion.scrolled);
        keepPlace(
          cardIn(list, key)?.querySelector<HTMLElement>(
            '[data-disclosure-body]',
          )?.offsetHeight ?? 0,
          motion.place,
        );
        // Whatever the page does once the content goes still slides instead of jumping.
        const tops = measureFlow(list);
        if (tops) pending.current = { tops };
        // At once: a motion turned back holds nothing past this frame.
        flushSync(() => setClosingKey(undefined));
      });
    },
    [],
  );

  /** Turns the motion of this item back, if it is on its way the other way. */
  function turn(key: number, away: boolean) {
    const motion = running.current;
    if (
      motion?.key !== key ||
      motion.done ||
      motion.away === away ||
      motion.animations[0]!.playState === 'finished'
    )
      return false;
    motion.away = away;
    for (const animation of motion.animations) {
      // Held at whichever end it comes to, until the content is taken off the page.
      animation.effect?.updateTiming({ fill: 'both' });
      animation.reverse();
    }
    const body = cardIn(listRef.current, key)?.querySelector<HTMLElement>(
      '[data-disclosure-body]',
    );
    if (body) body.inert = away;
    return true;
  }

  useLayoutEffect(() => {
    const list = listRef.current;
    // A finished fold: its content is gone now, so the held positions can go too.
    const fold = running.current;
    if (fold?.done) {
      running.current = null;
      for (const animation of fold.animations) animation.cancel();
      const card = cardIn(list, fold.key);
      if (card) stopFrame(card);
      if (fold.place !== undefined) scrollPage(fold.place - window.scrollY);
    }
    const next = pending.current;
    if (!next || !list) return;
    pending.current = null;
    const card =
      next.entering === undefined ? null : cardIn(list, next.entering);
    const body = card?.querySelector<HTMLElement>('[data-disclosure-body]');
    // All that has to be measured first: then the browser lays the page out once.
    const height = body?.offsetHeight ?? 0;
    const edge = card && readEdge(card, height, 0);
    const scrolled =
      card && reveal && !next.stay ? scrollPage(reveal(card)) : 0;
    if (!next.tops) return;
    // The bottom of the frames around the list (the card, the page's panel) goes down with the
    // content, not at once.
    const around = playFlow(list, next.tops, unfoldWith, next.frames);
    if (!edge || !body || next.entering === undefined) return;
    run(
      next.entering,
      [
        ...moveEdge(edge, unfoldWith),
        // The content settles in a moment after the edge starts moving.
        ...fadingParts(body).map((part) =>
          part.animate(
            [
              { opacity: 0, transform: 'translateY(-0.375rem)' },
              { opacity: 1, transform: 'none' },
            ],
            { ...unfoldWith, delay: 40, fill: 'backwards' },
          ),
        ),
        ...around,
      ],
      false,
      scrolled,
    );
  }, [openKey, closingKey, unfoldWith, reveal, run]);

  /** Stops a motion where it is (positions measured first keep the page from jumping). */
  function stopMotion() {
    const motion = running.current;
    running.current = null;
    for (const animation of motion?.animations ?? []) animation.cancel();
    const card = motion && cardIn(listRef.current, motion.key);
    if (card) stopFrame(card);
  }

  function open(key: number, stay = false) {
    // Open already (a second click on the way): the motion goes on as it is.
    if (openNow.current === key) return;
    openNow.current = key;
    if (turn(key, false)) {
      setClosingKey(undefined);
      setOpenKey(key);
      return;
    }
    const tops = measureFlow(listRef.current);
    stopMotion();
    // Content that stays on the page while folded can be used again.
    const body = cardIn(listRef.current, key)?.querySelector<HTMLElement>(
      '[data-disclosure-body]',
    );
    if (body) body.inert = false;
    if (listRef.current)
      pending.current = {
        // None: nothing is to move, the opened item is only scrolled into view.
        tops,
        frames: tops ? measureFrames(listRef.current) : undefined,
        entering: key,
        stay,
      };
    setClosingKey(undefined);
    setOpenKey(key);
  }

  function close() {
    const key = openKey;
    if (key === undefined) return;
    openNow.current = undefined;
    setOpenKey(undefined);
    const list = listRef.current;
    const card = cardIn(list, key);
    const body = card?.querySelector<HTMLElement>('[data-disclosure-body]');
    if (!list || !card || !body || !canAnimate(body)) return;
    if (turn(key, true)) {
      setClosingKey(key);
      return;
    }
    stopMotion();
    const height = body.offsetHeight;
    // How tall the frames around will be without the content: shorter by it.
    const after = measureFrames(list);
    for (const [frame, tall] of after) after.set(frame, tall - height);
    // Scrolled near the bottom, the shorter page pulls the scroll back once the content
    // goes, and everything on screen goes down by that much: that move happens now, with
    // the fold, instead of as a jump at its end.
    const pullBack = pullBackOf(height);
    const bottom = card.getBoundingClientRect().bottom - 1;
    const edge = readEdge(card, 0, height);
    // Everything below rises with the card's bottom edge; held there until the content goes.
    const below = holdFlow(
      list,
      (element) =>
        element.getBoundingClientRect().top >= bottom
          ? pullBack - height
          : pullBack,
      foldWith,
      // Their bottom edge comes up with the content (held there until the content is gone).
      after,
    );
    const animations = [
      ...moveEdge(edge, { ...foldWith, fill: 'forwards' }),
      // The content is gone before the edge reaches it.
      ...fadingParts(body).map((part) =>
        part.animate(
          [{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }],
          { ...foldWith, fill: 'forwards' },
        ),
      ),
      ...below,
    ];
    body.inert = true;
    run(key, animations, true, pullBack);
    setClosingKey(key);
  }

  return {
    listRef,
    openKey,
    /** The item whose content is folding away: still rendered, no longer open. */
    closingKey,
    toggle(key: number) {
      if (openKey === key) close();
      else open(key);
    },
    /**
     * Opens an item already in the list, unfolding it as a click on its row does. `stay`: the page
     * is not scrolled for it to be seen.
     */
    open,
    /** Opens an item that is being added: ListMotion already moves the list for it. */
    openAdded(key: number) {
      openNow.current = key;
      stopMotion();
      setClosingKey(undefined);
      setOpenKey(key);
    },
  };
}
