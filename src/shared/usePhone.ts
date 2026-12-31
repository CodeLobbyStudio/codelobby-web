import { useSyncExternalStore } from 'react';

/** A phone, held upright or on its side (then it is wide, but as low as no other screen a finger touches). */
const phoneQuery =
  '(max-width: 44rem), (pointer: coarse) and (max-height: 33.999rem)';

/** No mouse: nothing can be dragged onto the page, and nothing is pointed at before it is pressed. */
const fingerQuery = '(pointer: coarse)';

const listenTo = (media: string) => (changed: () => void) => {
  const query = window.matchMedia?.(media);
  query?.addEventListener?.('change', changed);
  return () => query?.removeEventListener?.('change', changed);
};
const matches = (media: string) => () =>
  window.matchMedia?.(media)?.matches === true;

const listenToPhone = listenTo(phoneQuery);
const listenToFinger = listenTo(fingerQuery);

/** Whether the page is laid out for a phone now: turned or made wider, it changes at once. */
export function usePhone() {
  return useSyncExternalStore(listenToPhone, matches(phoneQuery), () => false);
}

/** Whether the page is used with a finger: words about dragging files are then not said. */
export function useFinger() {
  return useSyncExternalStore(
    listenToFinger,
    matches(fingerQuery),
    () => false,
  );
}
