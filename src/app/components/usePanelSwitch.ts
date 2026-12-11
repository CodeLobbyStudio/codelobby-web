import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { inDark } from '../dark';

/*
 * Moving between the pages of one switch (the profile's categories, the two documents): the page
 * stays where it was scrolled, the white panel grows or shrinks to the new content's height instead
 * of jumping (the footer goes with it), the new content comes in from the side the switch's thumb
 * goes to (14 px, fading in) and the title with its line rises a little. The content is the real
 * page from its first frame: it can be read and clicked while it settles. A page still loading
 * (marked aria-busy) keeps the panel's height until its content comes. With less motion, no
 * movement. Give the returned refs to the title block, the panel and the box of its content.
 *
 * A page that gets shorter than the place it is scrolled to cannot stay there by itself: the
 * browser pulls it up to its new end. With `hold` it is kept long enough (the room lies between the
 * panel and the footer), so the switch stays under the pointer whatever is picked; the room goes
 * again as the page is scrolled back up.
 */

/** How the new page comes in: on the way the switch's thumb goes, gently braking. */
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * The panel's change of height: starting softly as well as ending so (at the bottom of the page
 * the scroll follows it), for longer the more it changes (300 ms, up to 560 ms).
 */
const RESIZE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

function resizeMs(change: number) {
  return Math.round(Math.min(560, 300 + Math.abs(change) * 0.6));
}

/**
 * For so long after the panel's content is there, what still comes into it from the server (one more
 * row, a field over a long list) takes the panel's end with it, instead of throwing it down in one frame.
 */
const lateMs = 3000;

/**
 * The site's frame is at least a window tall; so much more keeps a page scrolled this far in place
 * (styles.css: .site-shell; not under „Wylogować się?”, which is a screen of its own).
 */
function giveRoom(shell: HTMLElement | null, room: number) {
  if (room > 0) shell?.style.setProperty('--held-scroll', `${room}px`);
  else shell?.style.removeProperty('--held-scroll');
}

/**
 * While the panel shrinks to a shorter page, the site's frame ends where it will end after all: a
 * wheel still turning would take the page further down, and the shrinking panel would then pull it
 * back up. In the window nothing looks different.
 */
function endAt(shell: HTMLElement | null, end?: number) {
  if (!shell) return;
  shell.style.maxHeight = end === undefined ? '' : `${end}px`;
  shell.style.overflowY = end === undefined ? '' : 'clip';
}

function lessMotion() {
  return Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
}

/**
 * `order`: the switch's pages from left to right (the side the new content comes from). `keep`:
 * the page stays where it was scrolled (picked in the switch); else it opens from the top
 * (RouteEffects), as after any other link. `hold`: kept there also when the new page is shorter.
 */
export function usePanelSwitch(
  path: string,
  order: readonly string[],
  keep: boolean,
  hold = false,
) {
  const hero = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const was = useRef(path);
  /** The panel's height as last seen at rest (kept up to date while content loads or changes). */
  const height = useRef<number>(undefined);
  const resizing = useRef<Animation>(undefined);
  /**
   * Where the page was scrolled before the change. Measuring the new content lays the page out
   * shorter for a moment, and the browser then cuts the scroll short (to the top, on a short
   * page); it is put back once the panel has its old height again, and only the panel's
   * settling brings it up, gently.
   */
  const scrolled = useRef(0);
  /** With `hold`: the site's frame and how much room it has been given, in pixels. */
  const shell = useRef<HTMLElement>(null);
  const room = useRef(0);
  /** Stops following content that comes late. */
  const leaveLate = useRef<() => void>(undefined);
  /** What notes the panel's height (`height`). */
  const heights = useRef<ResizeObserver>(undefined);

  /** `natural`: the panel's height with the content it has now. */
  const followLate = useCallback(
    (box: HTMLElement, content: HTMLElement, natural: number) => {
      leaveLate.current?.();
      if (
        typeof ResizeObserver === 'undefined' ||
        typeof box.animate !== 'function' ||
        lessMotion()
      )
        return;
      let size = content.getBoundingClientRect().height;
      const observer = new ResizeObserver(() => {
        const now = content.getBoundingClientRect().height;
        const change = now - size;
        if (Math.abs(change) < 1) return;
        size = now;
        // While one page turns into another in the dark nobody sees it: it simply has its new height, and does
        // not go on growing in the light.
        if (inDark()) {
          natural += change;
          resizing.current?.cancel();
          return;
        }
        const moving = resizing.current?.playState === 'running';
        // At rest the panel is already laid out with what has come, but not drawn so yet.
        const seen = moving ? box.getBoundingClientRect().height : natural;
        natural += change;
        resizing.current?.cancel();
        if (hold) endAt(shell.current);
        const resize = box.animate(
          [
            { height: `${seen}px`, overflow: 'clip' },
            { height: `${natural}px`, overflow: 'clip' },
          ],
          {
            duration: resizeMs(natural - seen),
            easing: moving ? EASE : RESIZE_EASE,
          },
        );
        resizing.current = resize;
        resize.onfinish = () => {
          height.current = box.getBoundingClientRect().height;
        };
        // The panel's size has just been changed from within a report of sizes: Safari tells of that as
        // of an error. It is looked at again from the next picture on.
        heights.current?.unobserve(box);
        window.requestAnimationFrame(() => heights.current?.observe(box));
      });
      // What the person does in it has its own motion, and a window made narrower none.
      const leave = () => {
        observer.disconnect();
        window.clearTimeout(timer);
        for (const type of ['pointerdown', 'keydown'])
          content.removeEventListener(type, leave, true);
        window.removeEventListener('resize', leave);
      };
      const timer = window.setTimeout(leave, lateMs);
      for (const type of ['pointerdown', 'keydown'])
        content.addEventListener(type, leave, true);
      window.addEventListener('resize', leave);
      observer.observe(content);
      leaveLate.current = leave;
    },
    [hold],
  );

  useEffect(() => {
    const note = () => {
      scrolled.current = window.scrollY;
      // Scrolled back up, the page needs less of the room it was given: it goes unseen, under the
      // window's end. Not while „Wylogować się?” covers the page: that screen opens at its own top,
      // and „Anuluj” brings the page back as it was left.
      if (
        room.current > window.scrollY &&
        !panel.current?.closest('[data-covered]')
      ) {
        room.current = Math.max(0, Math.ceil(window.scrollY));
        giveRoom(shell.current, room.current);
      }
    };
    note();
    window.addEventListener('scroll', note, { passive: true });
    return () => window.removeEventListener('scroll', note);
  }, []);

  useLayoutEffect(() => {
    const box = panel.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (resizing.current?.playState !== 'running')
        height.current = box.getBoundingClientRect().height;
    });
    observer.observe(box);
    heights.current = observer;
    return () => {
      heights.current = undefined;
      observer.disconnect();
    };
  }, []);

  // The section just come to: its first content may still be on its way.
  useLayoutEffect(() => {
    if (panel.current && body.current)
      followLate(
        panel.current,
        body.current,
        panel.current.getBoundingClientRect().height,
      );
    return () => leaveLate.current?.();
  }, [followLate]);

  // A button that shows more in place ([data-grows]): the panel's end goes down with it.
  useEffect(() => {
    const content = body.current;
    if (!content) return;
    const grows = (event: MouseEvent) => {
      const box = panel.current;
      if (
        box &&
        event.target instanceof Element &&
        event.target.closest('[data-grows]')
      )
        followLate(box, content, box.getBoundingClientRect().height);
    };
    content.addEventListener('click', grows, true);
    return () => content.removeEventListener('click', grows, true);
  }, [followLate]);

  // Leaving the section, the frame is as any other page has it.
  useLayoutEffect(() => {
    const frame = panel.current?.closest<HTMLElement>('.site-shell') ?? null;
    shell.current = frame;
    return () => {
      giveRoom(frame, 0);
      endAt(frame);
    };
  }, []);

  useLayoutEffect(() => {
    const box = panel.current;
    const content = body.current;
    const heading = hero.current;
    if (!box || !content || !heading) return;
    const from = was.current;
    was.current = path;
    // Mid-way through a resize (a quick second click) it goes on from where it is.
    const before =
      resizing.current?.playState === 'running'
        ? box.getBoundingClientRect().height
        : height.current;
    resizing.current?.cancel();
    if (hold) endAt(shell.current);
    height.current = box.getBoundingClientRect().height;
    if (from === path) return;
    leaveLate.current?.();
    const keepScroll = (top: number) => {
      if (keep && Math.abs(window.scrollY - top) > 0.5)
        window.scrollTo({ top, behavior: 'instant' });
    };
    if (hold) {
      // Before anything is drawn: the switch's own measuring may already have laid the shorter page
      // out, and the browser cut the scroll with it. Never held further down than the panel's own
      // top under the site's bar: come back to by the browser's back from far down a long page, a
      // short one would stand out of sight above the window, on its empty room.
      const bar =
        document.querySelector('.site-header--sticky')?.getBoundingClientRect()
          .bottom ?? 0;
      const panelTop = box.getBoundingClientRect().top + window.scrollY - bar;
      if (keep)
        scrolled.current = Math.min(scrolled.current, Math.max(0, panelTop));
      room.current = keep ? Math.ceil(scrolled.current) : 0;
      giveRoom(shell.current, room.current);
      keepScroll(scrolled.current);
    }
    const motion = !lessMotion() && typeof box.animate === 'function';
    const side = order.indexOf(path) > order.indexOf(from) ? 1 : -1;
    /** From the height it had to the new content's, then that content comes in. */
    const settle = (top: number) => {
      const after = box.getBoundingClientRect().height;
      height.current = after;
      if (!motion) return;
      followLate(box, content, after);
      // Opened further down (the browser's back to where a document was left): with the old, shorter
      // height it could not stand there, and at its place the panel's end is far away anyway.
      const inside = !keep && window.scrollY > 1;
      if (before !== undefined && Math.abs(before - after) > 1 && !inside) {
        // Already scrolled further than the new page goes (it was long in coming): ended at once, the page
        // would jump up. It is brought up by the shrinking panel instead.
        const end = shell.current?.offsetHeight ?? 0;
        if (
          hold &&
          after < before &&
          window.scrollY <= end - window.innerHeight
        )
          endAt(shell.current, end);
        const resize = box.animate(
          [
            { height: `${before}px`, overflow: 'clip' },
            { height: `${after}px`, overflow: 'clip' },
          ],
          { duration: resizeMs(after - before), easing: RESIZE_EASE },
        );
        resizing.current = resize;
        resize.onfinish = () => {
          if (hold) endAt(shell.current);
          height.current = box.getBoundingClientRect().height;
        };
        keepScroll(top);
      }
      content.animate(
        [
          { opacity: 0, transform: `translateX(${side * 14}px)` },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 320, easing: EASE },
      );
    };
    if (motion)
      heading.animate(
        [
          { opacity: 0.25, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 260, easing: EASE },
      );
    const pending = () => content.querySelector('[aria-busy="true"]') !== null;
    if (before === undefined || !pending()) {
      settle(scrolled.current);
      return;
    }
    // The page's content is still on its way (Moje zadania): the panel keeps its height, with
    // no collapse and regrowth, until it comes; then it settles once.
    box.style.minHeight = `${before}px`;
    height.current = before;
    keepScroll(scrolled.current);
    const watch = new MutationObserver(() => {
      if (pending()) return;
      watch.disconnect();
      const top = window.scrollY;
      box.style.minHeight = '';
      settle(top);
    });
    watch.observe(content, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-busy'],
    });
    return () => {
      watch.disconnect();
      box.style.minHeight = '';
    };
  }, [path, order, keep, hold, followLate]);

  return { hero, panel, body };
}
