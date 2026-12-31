import { useEffect } from 'react';
import type { RefObject } from 'react';

/** With a mouse at hand: no keyboard comes up over the page when the field gets the focus. */
export function hasMouse() {
  return !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
}

/**
 * With a mouse, one can type into the page's first field at once. Not on a phone, where the
 * keyboard would cover the page, nor for someone going through it with the keyboard. A page
 * without the field (another step is open) keeps its focus.
 */
export function useFirstField(field: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    if (!hasMouse()) return;
    const frame = requestAnimationFrame(() => {
      if (document.querySelector('a:focus-visible, button:focus-visible'))
        return;
      field.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [field]);
}
