import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** The thinnest the unfold starts from (2.5rem, as in showcase.css). */
const STRIP = 40;

/**
 * The frame the white panel unfolds in on entering the page (showcase.css, .showcase-reveal). Before
 * the first paint it notes how far the window reaches below the panel's top when the page opens at
 * its top (--showcase-reveal-to), so that the unfold ends right at the window's bottom edge: it is
 * seen for its whole length, as the profile's short panel is, instead of running on below the
 * screen for half its time.
 */
export function ShowcaseReveal({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    // From the layout, not the box on screen: the unfold's first step already moves the frame
    // up by nearly its height (getBoundingClientRect would count that in).
    let top = 0;
    for (
      let node: HTMLElement | null = element;
      node;
      node = node.offsetParent as HTMLElement | null
    )
      top += node.offsetTop;
    // On the frame and the panel only (not inherited, showcase.css): nothing else is restyled.
    const to = `${Math.max(STRIP, Math.round(window.innerHeight - top))}px`;
    for (const target of [element, element.firstElementChild])
      if (target instanceof HTMLElement)
        target.style.setProperty('--showcase-reveal-to', to);
  }, []);
  return (
    <div className="showcase-reveal" ref={frame}>
      {children}
    </div>
  );
}
