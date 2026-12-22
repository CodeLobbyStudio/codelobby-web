import { useEffect, useRef, useState } from 'react';
import { RootMark } from '../../RootMark';
import { wantsStill } from './motion';

/** Scrolled this far, the page is being read already (px). */
const scrolledPx = 8;
const clearMs = 360;

/**
 * The page is dark when it comes, and the day comes up: one soft veil of night slides down off it,
 * so the light reaches the headline first. The veil only moves, so the graphics card does it alone:
 * nothing is painted again on the way, and what the page is busy with cannot make it stutter.
 * The veil sticks to the viewport within the opening. When someone scrolls at once, what is left
 * of the dark clears softly.
 * `quick`: come to from another page of the site, where the dark is the page just left.
 */
export function Night({ quick = false }: { quick?: boolean }) {
  const [over, setOver] = useState(wantsStill);
  const sky = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (over) return;
    let clearing: Animation | undefined;
    const clear = () => {
      if (window.scrollY < scrolledPx) return;
      window.removeEventListener('scroll', clear);
      clearing = sky.current?.animate?.(
        { opacity: [1, 0] },
        { duration: clearMs, easing: 'ease-out', fill: 'forwards' },
      );
      clearing?.addEventListener('finish', () => setOver(true));
    };
    window.addEventListener('scroll', clear, { passive: true });
    return () => {
      window.removeEventListener('scroll', clear);
      clearing?.cancel();
    };
  }, [over]);
  if (over) return null;
  return (
    <div
      className="home-night"
      data-quick={quick || undefined}
      aria-hidden="true"
    >
      {/* The header comes out of the dark with the light (styles.css). On the way from another page
          the light is there from the start. */}
      {!quick && <RootMark has="home-night" />}
      <div className="home-night-sky" ref={sky}>
        <i onAnimationEnd={() => setOver(true)} />
      </div>
    </div>
  );
}
