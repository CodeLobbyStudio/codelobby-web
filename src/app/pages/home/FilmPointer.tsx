import { useLayoutEffect, useRef, useState } from 'react';
import type { FilmStep } from './films';

/** When, in a step with a click, the pointer is there and presses. The next step answers. */
const pressAt = 720;

/** Where there is no mouse: the narrow films of a phone, and any screen worked with a finger. */
const touched = '(max-width: 44rem), (pointer: coarse)';

/**
 * The film's mouse pointer: it goes to what the step clicks, leans on it and lets go. All of it is
 * done with animations of ready layers, so a pause stops it wherever it is. On a phone it is a finger's touch: it
 * does not travel over the screen, it comes down on what it presses and is gone.
 */
export function FilmPointer({
  steps,
  step,
}: {
  steps: readonly FilmStep[];
  step: number;
}) {
  const pointer = useRef<HTMLSpanElement>(null);
  const place = useRef<{ x: number; y: number }>(undefined);
  const [touch] = useState(() => window.matchMedia?.(touched).matches ?? false);
  const { click, writes, rests = 0 } = steps[step]!;
  // Not needed now nor next, it is away: it never lies on what is being read.
  const idle = !click && (writes || !steps[step + 1]?.click);
  // A field one is about to write in does not give way like a button.
  const field = steps[step + 1]?.writes;

  useLayoutEffect(() => {
    const across = pointer.current;
    const down = across?.firstElementChild as HTMLElement | null;
    const scene = across?.parentElement;
    if (!scene || !across || !down) return;
    const box = scene.getBoundingClientRect();
    // On a big screen the films are enlarged (home.css): measured in its pixels, moved in theirs.
    const zoom = box.width / scene.offsetWidth || 1;
    const put = (x: number, y: number) => {
      place.current = { x, y };
      across.style.translate = `${x}px`;
      down.style.translate = `0 ${y}px`;
    };
    if (!place.current)
      put((box.width / zoom) * 0.7, (box.height / zoom) * 0.9);

    const target = scene.querySelector(`[data-point="${click}"]`);
    if (!click || !target) return;
    const { x: fromX, y: fromY } = place.current!;
    const spot = target.getBoundingClientRect();
    // On its right side, so that what it says stays in sight.
    const width = spot.width / zoom;
    const x =
      (spot.left - box.left) / zoom +
      (touch ? width / 2 : Math.max(width * 0.6, width - 44));
    const y = (spot.top - box.top + spot.height * (touch ? 0.5 : 0.62)) / zoom;
    put(x, y);
    const press = pressAt + rests;
    if (touch)
      down.animate?.(
        [
          { opacity: 0, scale: 1.35 },
          { opacity: 1, scale: 1, offset: 0.3 },
          { opacity: 1, scale: 1, offset: 0.68 },
          { opacity: 0, scale: 1.1 },
        ],
        { delay: press - 200, duration: 720, easing: 'ease-out' },
      );

    // The farther, the longer, but never late: a near one it sets off for later.
    const way = Math.hypot(x - fromX, y - fromY);
    if (way > 1 && !touch) {
      const duration = Math.min(660, 380 + way * 0.5);
      const time = {
        delay: pressAt - 40 - duration,
        duration,
        fill: 'backwards' as const,
      };
      // Each way with its own easing: the path bends a little, like a hand's.
      across.animate?.([{ translate: `${fromX}px` }, { translate: `${x}px` }], {
        ...time,
        easing: 'cubic-bezier(0.45, 0, 0.15, 1)',
      });
      down.animate?.(
        [{ translate: `0 ${fromY}px` }, { translate: `0 ${y}px` }],
        { ...time, easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)' },
      );
    }

    const ring = down.querySelector('i');
    const arrow = down.querySelector('svg');
    arrow?.animate?.(
      [
        { scale: 1, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
        { scale: 0.8, offset: 0.3, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
        { scale: 1 },
      ],
      { delay: press, duration: 360 },
    );
    ring?.animate?.(
      [
        { opacity: 0, scale: 0.35 },
        { opacity: 1, scale: 0.7, offset: 0.22 },
        { opacity: 0, scale: 1.5 },
      ],
      {
        delay: press + 70,
        duration: 560,
        easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)',
      },
    );
    if (field) return;
    // It darkens as the pointer comes and gives way a few pixels, whatever its size.
    const pressed = 1 - Math.min(0.05, 7 / spot.width);
    target.animate?.(
      [
        { scale: 1, filter: 'brightness(1)' },
        { scale: 1, filter: 'brightness(0.94)', offset: 0.28 },
        {
          scale: pressed,
          filter: 'brightness(0.9)',
          offset: 0.48,
          easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
        },
        { scale: 1, filter: 'brightness(1)' },
      ],
      { delay: press - 150, duration: 520 },
    );
  }, [click, rests, field, step, touch]);

  return (
    <span
      className="film-pointer"
      ref={pointer}
      data-idle={idle || undefined}
      data-touch={touch || undefined}
    >
      <span>
        <i />
        <svg viewBox="0 0 24 24" width="26" height="26">
          <path d="M5 3.2 19.2 11l-6.3 1.9-3 6.1z" />
        </svg>
      </span>
    </span>
  );
}
