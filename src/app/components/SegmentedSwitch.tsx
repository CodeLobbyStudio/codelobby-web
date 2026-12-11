import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BoundWords } from '../../shared/components/BoundWords';
import { Icon } from '../../shared/components/Icon';
import { usePhone } from '../../shared/usePhone';

export type SwitchItem = {
  path: string;
  label: string;
  /** On a phone, where the pages stand side by side in one row all the same. */
  short?: string;
  icon?: string;
};

/** How long the thumb takes: a step to the next page briefly, a jump over several a little longer. */
function glideMs(distance: number) {
  return Math.round(Math.min(420, 240 + distance * 0.3));
}

/**
 * Pages side by side as a segmented control (showcase.css): plain links, so a click changes the
 * address, the title and the content at once, and a white thumb under the page open. The thumb is
 * the only thing that moves: it lies apart from the names (absolutely placed) and, the switch
 * staying on screen between its pages, slides to the page picked, fitting its width, for longer the
 * further it goes (glideMs); clicked again while on its way it goes on from where it is to the last
 * one picked (a CSS transition). The names are drawn in "difference" over it, so each letter is
 * dark exactly where the thumb is and light beside it, at every moment of the slide, on the pages
 * it passes too. On the first paint (a page opened directly, a link from elsewhere) and whenever
 * only sizes change it is in place at once: it never drifts into place by itself.
 */
export function SegmentedSwitch({
  label,
  items,
  pathname,
}: {
  /** The navigation's name ("Dokumenty", "Profil"). */
  label: string;
  items: readonly SwitchItem[];
  pathname: string;
}) {
  const phone = usePhone();
  const nav = useRef<HTMLElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  /** The page open at the last run: only a change of it moves the thumb with motion. */
  const was = useRef<string>(undefined);

  useLayoutEffect(() => {
    const box = nav.current;
    const mark = thumb.current;
    if (!box || !mark) return;
    /**
     * The thumb under the page open, to the pixel. Gliding (for a time that grows with the way)
     * only when the page picked has changed; anything else (the first paint, the names' widths
     * settling as the font comes, a new window size) puts it there at once.
     */
    const place = (glide: boolean) => {
      const link = box.querySelector<HTMLElement>('a[aria-current]');
      if (!link) return;
      if (glide) {
        const now =
          mark.getBoundingClientRect().left - box.getBoundingClientRect().left;
        mark.style.transition = '';
        mark.style.transitionDuration = `${glideMs(Math.abs(link.offsetLeft - box.scrollLeft - now))}ms`;
      } else {
        mark.style.transition = 'none';
      }
      mark.style.width = `${link.offsetWidth}px`;
      mark.style.height = `${link.offsetHeight}px`;
      mark.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
      if (!glide) {
        // Applied without motion, then motion allowed again for the next pick.
        void mark.offsetWidth;
        mark.style.transition = '';
      }
    };
    const changed = was.current !== undefined && was.current !== pathname;
    was.current = pathname;
    place(changed);
    mark.setAttribute('data-placed', '');
    // A narrow row that scrolls keeps the page open in sight.
    const open = box.querySelector<HTMLElement>('a[aria-current]');
    if (open && box.scrollWidth > box.clientWidth)
      box.scrollLeft =
        open.offsetLeft - (box.clientWidth - open.offsetWidth) / 2;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => place(false))
        : undefined;
    observer?.observe(box);
    return () => observer?.disconnect();
  }, [pathname]);

  return (
    <nav className="showcase-switch" aria-label={label} ref={nav}>
      <span className="showcase-switch-thumb" ref={thumb} aria-hidden="true" />
      {items.map(({ path, label: full, short, icon }) => {
        const name = (phone && short) || full;
        return (
          <Link
            key={path}
            to={path}
            // Picked here, the page stays where it was scrolled (RouteEffects); any other link to
            // it opens it from the top.
            state={{ fromSwitch: true }}
            aria-current={pathname === path ? 'page' : undefined}
            aria-label={name === full ? undefined : full}
          >
            <span className="showcase-switch-text">
              {icon ? (
                <>
                  <Icon name={icon} />{' '}
                  <span>
                    <BoundWords text={name} />
                  </span>
                </>
              ) : (
                <span>
                  <BoundWords text={name} />
                </span>
              )}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
