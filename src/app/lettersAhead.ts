import { whenSettled } from '../features/workspace/whenIdle';

/**
 * The letters of the lobby section and of a lobby itself (font size in rem, weight), those of
 * „Moje lobby” first. One left out, or no longer used, does no harm: this is only a head start.
 */
const letters: readonly (readonly [size: number, weight: number])[] = [
  [2.9375, 590],
  [0.9375, 590],
  [0.875, 520],
  [1.25, 650],
  [0.875, 580],
  [0.6875, 560],
  [1.125, 620],
  [0.6875, 510],
  [0.875, 480],
  [0.8125, 580],
  [1.1875, 650],
  [0.9375, 500],
  [1.0625, 620],
  [0.875, 510],
  [0.875, 550],
  [0.75, 600],
  [0.6875, 700],
  [0.8125, 600],
  [0.8125, 500],
  [1, 600],
  [1.625, 650],
  [0.75, 650],
  [0.75, 500],
  [0.875, 650],
];

/** What the font's files hold apart: plain letters, the Polish ones, figures, signs. */
const sample = 'Zażółć gęślą jaźń 0123456789 · „”';

/** How much of a free moment one size takes (ms); less is left to the frames. */
const roomMs = 8;

/** How many are ready: once for the whole visit. */
let ready = 0;

/**
 * The browser makes the letters of each size and weight when they are first laid out, some 4 ms for
 * each, and the lobby section has twenty of them: a third of the time its first opening took, all
 * at the click. They are made here one by one in free moments, out of sight. Gives back what stops
 * it (the page is left).
 */
export function lettersAhead() {
  if (
    ready >= letters.length ||
    typeof window.requestIdleCallback !== 'function'
  )
    return undefined;
  let box: HTMLElement | undefined;
  let idle = 0;
  const make = (free: IdleDeadline) => {
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('aria-hidden', 'true');
      box.style.cssText =
        'position:fixed;top:0;left:0;width:60rem;height:1px;contain:strict;visibility:hidden;pointer-events:none';
      box.textContent = sample;
      document.body.append(box);
    }
    while (ready < letters.length && free.timeRemaining() > roomMs) {
      const [size, weight] = letters[ready]!;
      ready += 1;
      box.style.fontSize = `${size}rem`;
      box.style.fontWeight = String(weight);
      // Asked for its size, it is laid out now.
      void box.scrollHeight;
    }
    if (ready < letters.length) idle = window.requestIdleCallback(make);
    else box.remove();
  };
  const cancel = whenSettled(() => {
    idle = window.requestIdleCallback(make);
  }, 1200);
  return () => {
    cancel();
    window.cancelIdleCallback(idle);
    box?.remove();
  };
}
