import { useLayoutEffect, useRef } from 'react';

const nowhere = () =>
  !document.activeElement || document.activeElement === document.body;

/**
 * The keyboard stays where the person is, though the button they pressed is locked while it works
 * (a locked button loses the focus) and goes once it has worked. Refused, the button has the focus
 * back; when the page has gone on to another `stage`, what came in the button's place takes it:
 * the element marked data-stage-focus.
 */
export function useFocusKept(pending: boolean, stage: string | undefined) {
  const pressed = useRef<HTMLElement>(undefined);
  useLayoutEffect(() => {
    if (pending) {
      const on = document.activeElement;
      if (on instanceof HTMLElement && on !== document.body)
        pressed.current = on;
      return;
    }
    if (pressed.current?.isConnected && nowhere())
      pressed.current.focus({ preventScroll: true });
  }, [pending]);
  useLayoutEffect(() => {
    const was = pressed.current;
    pressed.current = undefined;
    if (!was || was.isConnected || !nowhere()) return;
    document
      .querySelector<HTMLElement>('[data-stage-focus]')
      ?.focus({ preventScroll: true });
  }, [stage]);
}
