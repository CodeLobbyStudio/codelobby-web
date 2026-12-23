import { useState } from 'react';
import { useOnScreen, wantsStill } from './motion';
import { painted, paintedIn } from './painted';

/**
 * One pull of a dry brush in the colours of the dusk, between two parts of the page. It is painted
 * once, when the page comes to it; where that cannot be told it is simply there.
 */
export function Stroke() {
  const [paints] = useState(
    () => typeof IntersectionObserver !== 'undefined' && !wantsStill(),
  );
  const [ref, seen] = useOnScreen<HTMLDivElement>({
    share: 0.9,
    margin: '0px 0px -12% 0px',
    once: true,
  });
  return (
    <div
      className="home-stroke"
      ref={ref}
      data-waits={(paints && !seen) || undefined}
    >
      {/* Longer, not thicker, on a wide screen, and shorter on a phone: never stretched. */}
      <picture>
        <source
          media="(max-width: 40rem)"
          srcSet={paintedIn('stroke-telefon', [1200, 1895])}
          sizes="100vw"
        />
        <source
          media="(min-width: 243.75rem)"
          srcSet={paintedIn('stroke-najszerszy', [4700, 7268])}
          sizes="100vw"
        />
        <source
          media="(min-width: 165rem)"
          srcSet={paintedIn('stroke-szerszy', [3100, 4790])}
          sizes="100vw"
        />
        <source
          media="(min-width: 112.5rem)"
          srcSet={paintedIn('stroke-szeroki', [2200, 3400])}
          sizes="100vw"
        />
        <img
          src={painted('stroke', 1760)}
          srcSet={paintedIn('stroke', [1760, 2560, 3840])}
          sizes="100vw"
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </picture>
    </div>
  );
}
