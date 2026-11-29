import { useLayoutEffect, useRef } from 'react';
import {
  canAnimate,
  flowWithout,
  foldTiming,
  holdFlow,
  keepPlace,
  measureFlow,
} from './flowMotion';

type Item = { id: number };

/**
 * What is in a closed card is gone from sight before its closing edge comes to it. An open one is
 * covered by the edge as it is (its dark code, fading on white, would go through grey), and only
 * its top fades, with the card itself.
 */
function fadeContent(card: HTMLElement, timing: KeyframeAnimationOptions) {
  const [from, to] = card.querySelector(
    ':scope > [data-disclosure-body]:not([data-folded])',
  )
    ? [0.45, 0.8]
    : [0, 0.34];
  for (const part of card.children) {
    part.animate(
      [
        { opacity: 1 },
        { opacity: 1, offset: from },
        { opacity: 0, offset: to },
        { opacity: 0 },
      ],
      timing,
    );
  }
}

/**
 * Removing an item of a ListMotion list in one motion: the item folds up and fades while
 * everything below slides up into its place at the same time, and the bottom of the frames
 * around the list (card, section) comes up with it; then it is dropped from the
 * latest list (ListMotion finds nothing left to move). What is above stays where it is, also at
 * the end of the page (keepPlace). Without animations the item is dropped straight away.
 */
export function useItemMotion<T extends Item>(
  items: T[],
  onItems: (items: T[]) => void,
  /** How an item goes (default: as everything folds here). */
  fold: KeyframeAnimationOptions = foldTiming,
) {
  const leaving = useRef(new Set<number>());
  const elements = useRef(new Map<number, HTMLElement>());
  const latest = useRef({ items, onItems });
  // A table folded with its last row stays (empty): its fold ends once the row is gone.
  const folded = useRef<{ element: HTMLElement; animation: Animation }[]>([]);

  useLayoutEffect(() => {
    latest.current = { items, onItems };
    for (const { element, animation } of folded.current) {
      if (element.querySelector(':scope > [data-motion-id]')) continue;
      animation.cancel();
      element.inert = false;
    }
    folded.current = folded.current.filter(({ element }) =>
      element.querySelector(':scope > [data-motion-id]'),
    );
  });

  function itemRef(id: number) {
    return (element: HTMLElement | null) => {
      if (element) elements.current.set(id, element);
      else elements.current.delete(id);
    };
  }

  function remove(id: number) {
    if (leaving.current.has(id)) return;
    const drop = () => {
      leaving.current.delete(id);
      const current = latest.current;
      current.onItems(current.items.filter((item) => item.id !== id));
    };
    const element = elements.current.get(id);
    if (!element || !canAnimate(element)) {
      drop();
      return;
    }
    leaving.current.add(id);
    // The last row of a table goes with the table's header: the whole table folds.
    const table = element.parentElement;
    const lastRow =
      !!table?.matches('.item-table') &&
      table.querySelectorAll(':scope > [data-motion-id]').length === 1;
    const target: HTMLElement = lastRow && table ? table : element;
    const list = target.parentElement;
    const gap = list ? parseFloat(getComputedStyle(list).rowGap) || 0 : 0;
    const keep = () => keepPlace(target.offsetHeight + gap);
    keep();
    const before = measureFlow(list);
    const after = list ? flowWithout(target, list) : null;
    target.inert = true;
    const radius = getComputedStyle(target).borderTopLeftRadius;
    // Held where they end (fill: forwards) until React removes the item.
    const timing = { ...fold, fill: 'forwards' } as const;
    // A card closes: its bottom edge, drawn whole, comes up to its top just ahead of what is
    // below. Table rows have no edge of their own; they fold without scaling, so their cells stay
    // in their columns.
    const row = target.matches('.item-table, .item-table-row');
    const animation = target.animate(
      row
        ? [
            {
              opacity: 1,
              transform: 'none',
              clipPath: `inset(0 0 0 0 round ${radius})`,
            },
            { opacity: 0, offset: 0.85 },
            {
              opacity: 0,
              transform: 'translateY(-0.35rem)',
              clipPath: `inset(0 0 100% 0 round ${radius})`,
            },
          ]
        : [
            { opacity: 1 },
            { opacity: 1, offset: 0.45 },
            { opacity: 0, offset: 0.88 },
            { opacity: 0 },
          ],
      timing,
    );
    if (!row) fadeContent(target, timing);
    if (list && after) {
      holdFlow(
        list,
        (other) => {
          // What goes is not there to be measured: it stays where its list does.
          const measured = other === target ? list : other;
          return (
            (after.tops?.get(measured) ?? 0) - (before?.get(measured) ?? 0)
          );
        },
        fold,
        row ? after.frames : new Map([...after.frames, [target, 0]]),
      );
    }
    if (lastRow) folded.current.push({ element: target, animation });
    animation.addEventListener('finish', () => {
      // The page may have been scrolled further down meanwhile.
      keep();
      drop();
    });
  }

  return { itemRef, remove };
}
