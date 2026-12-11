import { useEffect, useLayoutEffect, useRef } from 'react';

/** How long the thumb takes: to the next value briefly, over several a little longer. */
function glideMs(distance: number) {
  return Math.round(Math.min(400, 260 + distance * 0.25));
}

/**
 * The white thumb of a track: under the option marked data-checked, sliding to the next one
 * picked (for longer the further it goes), in place at once on the first paint and when only the
 * track's width changes. Give the returned refs to the track and the thumb.
 */
export function useTrackThumb(checked: string) {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  /** The value picked at the last run: only a change of it moves the thumb with motion. */
  const was = useRef<string>(undefined);
  const place = useRef<(glide: boolean) => void>(undefined);
  const restore = useRef(0);

  useLayoutEffect(() => {
    const box = track.current;
    const mark = thumb.current;
    if (!box || !mark) return;
    place.current = (glide: boolean) => {
      const option = box.querySelector<HTMLElement>('[data-checked]');
      if (!option) return;
      const still =
        !glide ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (still) mark.style.transition = 'none';
      else {
        window.cancelAnimationFrame(restore.current);
        const now =
          mark.getBoundingClientRect().left - box.getBoundingClientRect().left;
        mark.style.transition = '';
        mark.style.transitionDuration = `${glideMs(Math.abs(option.offsetLeft - now))}ms`;
      }
      mark.style.width = `${option.offsetWidth}px`;
      mark.style.transform = `translateX(${option.offsetLeft}px)`;
      if (still) {
        // Applied without motion, then motion allowed again for the next pick: in the next
        // frame, not by making the page lay itself out once more right now (that doubled the
        // work of opening a step).
        window.cancelAnimationFrame(restore.current);
        restore.current = window.requestAnimationFrame(() => {
          mark.style.transition = '';
        });
      }
      mark.setAttribute('data-placed', '');
    };
    const changed = was.current !== undefined && was.current !== checked;
    was.current = checked;
    place.current(changed);
  }, [checked]);

  // A new width of the track (the window, the font): the thumb is in place at once.
  useEffect(() => {
    const box = track.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let width = box.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (box.offsetWidth === width) return;
      width = box.offsetWidth;
      place.current?.(false);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return { track, thumb };
}
