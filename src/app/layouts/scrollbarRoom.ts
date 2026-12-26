import { useEffect, useState } from 'react';

const supports = (property: string, value: string) =>
  typeof window !== 'undefined' && !!window.CSS?.supports?.(property, value);

/** The page under „Wylogować się?” is put aside whole (styles.css): out of sight, reach and hearing by that alone. */
export const putsAside = supports('content-visibility', 'hidden');

/** How wide the room is that the page keeps for its scrollbar (styles.css: scrollbar-gutter), in px. */
function room() {
  if (!supports('scrollbar-gutter', 'stable')) return 0;
  const { width } = document.documentElement.getBoundingClientRect();
  return Math.max(0, window.innerWidth - width);
}

/** The same through every change of the window: another zoom makes it narrower or wider. */
export function useScrollbarRoom() {
  const [px, setPx] = useState(room);
  useEffect(() => {
    const measure = () => setPx(room());
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return px;
}
