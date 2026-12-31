import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { HistoryMove } from '../../historyMove';
import { wasKept } from '../../keptPlace';
import { isPlainClick } from '../../pageTransition';
import { anchorOf } from '../../scrollToSection';
import { SegmentedSwitch } from '../../components/SegmentedSwitch';
import { usePanelSwitch } from '../../components/usePanelSwitch';
import { polishText } from '../../../shared/polishText';
import { RootMark } from '../../RootMark';
import '../showcase.css';
import './legal.css';

/** A part of a document: its anchor, its heading (numbered) and what it says. */
export type LegalSection = { id: string; title: string; content: ReactNode };

/** How far under the header a heading has to come for its part to be the one being read. */
const READING_LINE = 112;

function headerHeight() {
  return (
    parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue(
        '--sticky-header-height',
      ),
    ) || 0
  );
}

/**
 * The part being read: the last one whose heading has come up to a line just under the header.
 * The last parts of a document may be too short to bring their headings up there; for them the
 * line slides down over the last stretch of the page, to meet the last heading exactly at the
 * bottom, so each of them gets its turn in order and the last one is marked at the end.
 */
function partInView(ids: readonly string[]) {
  const headings = ids.flatMap((id) => document.getElementById(id) ?? []);
  if (!headings.length) return undefined;
  const scrolled = window.scrollY;
  const end = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  let line = headerHeight() + READING_LINE;
  // How far under the line the last heading stays with the page at its end.
  const short =
    headings.at(-1)!.getBoundingClientRect().top + scrolled - end - line;
  if (short > 0 && end > 0) {
    const from = Math.max(0, end - short);
    if (scrolled > from)
      line += (short * (scrolled - from)) / Math.max(1, end - from);
  }
  let found = headings[0].id;
  for (const heading of headings)
    if (heading.getBoundingClientRect().top <= line + 2) found = heading.id;
  return found;
}

/** How far down the page an element lies at rest, whatever moves it for now (the page's entrance). */
function restingTop(element: HTMLElement) {
  let top = element.offsetTop;
  for (
    let box = element.offsetParent;
    box instanceof HTMLElement;
    box = box.offsetParent
  )
    top += box.offsetTop + box.clientTop;
  return top;
}

/**
 * Where the page stands with a part's heading at rest: its title 24 px under the sticky header,
 * as the browser's own jump to the anchor puts it (the page's scroll-padding-top and the heading's
 * scroll-margin-top, legal.css).
 */
function partTop(heading: HTMLElement) {
  const padding =
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) ||
    0;
  const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
  const limit = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  return Math.min(limit, Math.max(0, restingTop(heading) - padding - margin));
}

/**
 * The part being read, followed once a frame while the page scrolls. A part picked in the
 * contents is marked at once and stays marked while the page glides to it (not the ones passed on
 * the way) and after, until the person scrolls the page by hand: then the marking follows the page
 * again, at once. `pick` takes the page to a part: the browser's own smooth scroll when the part is
 * at most one screen away, at once when it is further (and always with less motion).
 */
function useReading(ids: readonly string[], hash: string, kept: boolean) {
  const [current, setCurrent] = useState(ids[0]);
  const picked = useRef<{
    id: string;
    gliding: boolean;
    /** Where the glide stopped: scrolling away from there is the person's own. */
    stoppedAt: number;
    stop: () => void;
  }>(null);

  /** Marks the part in view again, at the next frame (set while the page is open). */
  const refresh = useRef<() => void>(() => {});

  /** The page at once at a part, marked; it stays marked until the person scrolls on. */
  const jumpTo = useCallback(
    (id: string) => {
      const heading = ids.includes(id) && document.getElementById(id);
      if (!heading) return;
      picked.current?.stop();
      window.scrollTo({ top: partTop(heading), behavior: 'instant' });
      picked.current = {
        id,
        gliding: false,
        stoppedAt: window.scrollY,
        stop: () => {},
      };
      refresh.current();
    },
    [ids],
  );

  useEffect(() => {
    if (!ids.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const pick = picked.current;
      if (
        pick &&
        (pick.gliding || Math.abs(window.scrollY - pick.stoppedAt) < 3)
      ) {
        setCurrent(pick.id);
        return;
      }
      picked.current = null;
      const found = partInView(ids);
      if (found) setCurrent(found);
    };
    const schedule = () => {
      frame ||= window.requestAnimationFrame(update);
    };
    refresh.current = schedule;
    // A press anywhere while gliding (the scrollbar too) is the person taking over.
    const takeOver = () => {
      if (picked.current?.gliding) picked.current.stop();
    };
    // A link to a part (/regulamin#konto) opens the document there; the browser's back, where it
    // was left.
    if (!kept) jumpTo(anchorOf(window.location.hash));
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pointerdown', takeOver, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pointerdown', takeOver);
      picked.current?.stop();
    };
  }, [ids, jumpTo, kept]);

  // A part named in the address while the document is open (a link to it, the address bar, Back):
  // the page right at it, the part marked as if picked, even near the end, where the line under
  // the header would otherwise land on a later one.
  const arrived = useRef(hash);
  useEffect(() => {
    if (arrived.current === hash) return;
    arrived.current = hash;
    jumpTo(anchorOf(hash));
  }, [hash, jumpTo]);

  function pick(id: string) {
    const heading = document.getElementById(id);
    if (!heading) return;
    picked.current?.stop();
    const target = partTop(heading);
    const near = Math.abs(target - window.scrollY) <= window.innerHeight;
    const smooth =
      near && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const pick = { id, gliding: smooth, stoppedAt: target, stop: () => {} };
    picked.current = pick;
    // The address is changed to it without the router: learnt later, it is no link to follow.
    arrived.current = `#${id}`;
    setCurrent(id);
    window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'instant' });
    if (!smooth) {
      pick.stoppedAt = window.scrollY;
      return;
    }
    // The glide is over when the browser says so (scrollend), or, where it does not, once the page
    // has stood still for a moment.
    let quiet = 0;
    const settle = () => {
      pick.gliding = false;
      pick.stoppedAt = window.scrollY;
      pick.stop();
    };
    const onScroll = () => {
      window.clearTimeout(quiet);
      quiet = window.setTimeout(settle, 150);
    };
    pick.stop = () => {
      pick.gliding = false;
      window.clearTimeout(quiet);
      window.removeEventListener('scrollend', settle);
      window.removeEventListener('scroll', onScroll);
    };
    window.addEventListener('scrollend', settle, { once: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    quiet = window.setTimeout(settle, 150);
  }

  return [current, pick] as const;
}

/**
 * The document's contents: its parts in order, on a thin rail, with a mark on the rail beside the
 * part being read. The mark glides from part to part (a new part mid-way only turns it, nothing
 * waits in a queue) and is as tall as the part's name, on one line or two. A list too long for the
 * screen scrolls on its own, keeping the marked part in sight.
 */
function Contents({
  sections,
  current,
  onPick,
}: {
  sections: readonly LegalSection[];
  current: string | undefined;
  onPick: (id: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = scroller.current;
    const line = mark.current;
    if (!box || !line) return;
    const place = () => {
      // Only a list that does scroll keeps the wheel to itself; a short one lets the page scroll.
      box.toggleAttribute('data-scrolls', box.scrollHeight > box.clientHeight);
      const link = box.querySelector<HTMLElement>('a[aria-current]');
      if (!link) return;
      // To the fraction of a pixel, where the list has scrolled to included.
      const at = link.getBoundingClientRect();
      const top = at.top - box.getBoundingClientRect().top + box.scrollTop;
      line.style.transform = `translateY(${top}px) scaleY(${at.height})`;
    };
    place();
    // From the first frame on the mark glides; it does not slide in from the top.
    const frame = window.requestAnimationFrame(() =>
      line.setAttribute('data-placed', ''),
    );
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(place)
        : undefined;
    observer?.observe(box);
    if (box.firstElementChild) observer?.observe(box.firstElementChild);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [current]);

  // The marked part stays in sight in a list that scrolls on its own (never the page).
  useEffect(() => {
    const box = scroller.current;
    const link = box?.querySelector<HTMLElement>('a[aria-current]');
    if (!box || !link || box.scrollHeight <= box.clientHeight) return;
    const margin = 32;
    const top = link.offsetTop - margin;
    const bottom =
      link.offsetTop + link.offsetHeight + margin - box.clientHeight;
    if (box.scrollTop <= top && box.scrollTop >= bottom) return;
    box.scrollTo({
      top: box.scrollTop > top ? top : bottom,
      behavior: 'instant',
    });
  }, [current]);

  return (
    <nav className="legal-contents" aria-label="Spis treści">
      <p>Na tej stronie</p>
      <div className="legal-contents-list" ref={scroller}>
        <ol>
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={current === id ? 'true' : undefined}
                onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  onPick(id);
                }}
              >
                {title}
              </a>
            </li>
          ))}
        </ol>
        <span className="legal-contents-mark" ref={mark} aria-hidden="true" />
      </div>
    </nav>
  );
}

/**
 * Regulamin and Polityka prywatności, and the two guides (guide/GuidePage.tsx), one layout in the style of Kontakt and Zespół (showcase.css),
 * as Positive Group shows its documents: centred at the top the badge, the title, its lead and the
 * switch between the two; then the text on a white panel, on its left (under the sticky header,
 * standing still) the document's contents with the part being read marked, on its right the date it
 * holds from and the text. Both documents are this one component (LegalDocumentPage), so moving
 * between them keeps the page and the switch on screen: the white thumb slides, the title and the
 * text change at once. On a phone the contents are left out.
 */
export function LegalLayout({
  badge = 'Dokumenty',
  pages,
  meta,
  sections = [],
  children,
}: {
  /** What they are together, over the title. */
  badge?: string;
  /**
   * Every document's title and line, by its address, in the order of the switch under the title;
   * the one open is the one at this address.
   */
  pages: readonly {
    path: string;
    title: string;
    /** Its name in the switch on a phone. */
    short?: string;
    lead: string;
  }[];
  meta?: ReactNode;
  sections?: readonly LegalSection[];
  children?: ReactNode;
}) {
  const { pathname, state } = useLocation();
  const [items] = useState(() =>
    pages.map(({ title, short, path }) => ({ label: title, short, path })),
  );
  const [paths] = useState(() => pages.map(({ path }) => path));
  const at = pathname.replace(/\/+$/, '');
  const open = pages.some((page) => page.path === at) ? at : pages[0].path;
  // Moving between the two: as between the profile's categories (usePanelSwitch). Gone back to by
  // the browser's back, a document stands where it was left instead (RouteEffects).
  const byHistory = useContext(HistoryMove);
  const { hero, panel, body } = usePanelSwitch(
    open,
    paths,
    state?.fromSwitch === true && !byHistory,
  );
  return (
    <div className="showcase legal-page">
      <RootMark has="legal-page" />
      <header className="legal-hero">
        <div className="legal-hero-text" ref={hero}>
          {/*
            Both documents' titles and lines lie in one place, only the open one seen and read:
            the block is as tall as the taller, so the switch under it stays put.
          */}
          {pages.map((page) => {
            const shown = page.path === open;
            const Title = shown ? 'h1' : 'p';
            return (
              <div
                key={page.path}
                className="legal-hero-layer"
                aria-hidden={shown ? undefined : true}
                inert={!shown}
              >
                <Title
                  id={shown ? 'legal-title' : undefined}
                  className="showcase-title"
                >
                  {page.title}
                </Title>
                <p className="legal-lead">{polishText(page.lead)}</p>
              </div>
            );
          })}
        </div>
        <SegmentedSwitch label={badge} items={items} pathname={open} />
      </header>
      <div className="showcase-panel legal-panel" ref={panel}>
        <div className="legal-panel-body" ref={body}>
          {/* One per document: its contents and the part being read start anew with it. */}
          <DocumentBody key={open} meta={meta} sections={sections}>
            {children}
          </DocumentBody>
        </div>
      </div>
    </div>
  );
}

/** One document on the white panel: its contents beside its text. */
function DocumentBody({
  meta,
  sections,
  children,
}: {
  meta?: ReactNode;
  sections: readonly LegalSection[];
  children?: ReactNode;
}) {
  const location = useLocation();
  const byHistory = useContext(HistoryMove);
  const [kept] = useState(() => wasKept(location, byHistory));
  const [ids] = useState(() => sections.map(({ id }) => id));
  const [current, pick] = useReading(ids, location.hash, kept);

  function goTo(id: string) {
    pick(id);
    window.history.replaceState(window.history.state, '', `#${id}`);
    document.getElementById(id)?.focus({ preventScroll: true });
  }

  return (
    <>
      {sections.length > 0 && (
        <aside className="legal-aside">
          <Contents sections={sections} current={current} onPick={goTo} />
        </aside>
      )}
      <DocumentText meta={meta} sections={sections}>
        {children}
      </DocumentText>
    </>
  );
}

/**
 * The document's text. Apart from the part being read (and memoised): scrolling past a heading
 * moves only the mark in the contents, and the whole text is not gone through again each time.
 */
const DocumentText = memo(function DocumentText({
  meta,
  sections,
  children,
}: {
  meta?: ReactNode;
  sections: readonly LegalSection[];
  children?: ReactNode;
}) {
  return (
    <article className="legal-article" aria-labelledby="legal-title">
      {meta && <p className="legal-meta">{meta}</p>}
      <div className="legal-body">
        {sections.map(({ id, title: heading, content }) => (
          <section key={id} aria-labelledby={id}>
            <h2 id={id} tabIndex={-1}>
              {heading}
            </h2>
            {polishText(content)}
          </section>
        ))}
        {children}
      </div>
    </article>
  );
});
