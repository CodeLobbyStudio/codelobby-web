import { followScroll, placeOf } from '../../shared/pagePlace';
import { inDark } from '../dark';
import { glideAhead } from '../scrollToSection';

/**
 * What the header lies on, on the home page: the mist (the page at its very top: no ground of its
 * own), the light part, or the dark one (as on every other page). The first two have dark words.
 */
export type HeaderOver = 'mist' | 'light' | 'dark';

/**
 * Scrolled this far, the header has a ground of its own (px); it comes with the page, not at once.
 * The headline goes out before it is under it (home.css: home-goes-under). Where the browser cannot
 * do that, the ground is there sooner, before the headline.
 */
const liftPx = window.CSS?.supports?.('animation-timeline: view()') ? 56 : 32;

/**
 * The header darkens while this much of the painted dusk, which joins the light part of the page to
 * the dark one, goes under it.
 */
const darkens = { from: 0.3, to: 0.7 };

/** The page still for so long, the header does not stay half way (ms). */
const settleMs = 140;
/** So much of that way back is not a turn yet, only a hand not quite steady. */
const slack = 0.1;
/** And for so long, its quiet links take their own colour back: the change is over by then (ms). */
const quietMs = 520;

/**
 * The page gliding to a section or to its top, the header is led by where the page will be in so
 * long (ms): its colours change softly, and led by where the page is, they came after it had stopped.
 * Down it sets off sooner: a header still light over the dark page is seen far more than a dark one
 * over the light. Both are where its brightness, frame by frame, was nearest to the page's under it.
 */
const aheadMs = { down: 230, up: 60 };

/** Where the page is, or while it glides, where it soon will be. */
function soon(scrollY: number) {
  const below = glideAhead(aheadMs.down);
  if (below === undefined) return scrollY;
  return below < scrollY ? (glideAhead(aheadMs.up) ?? scrollY) : below;
}

const within = (value: number) => Math.min(1, Math.max(0, value));

/**
 * How dark the header is (0–1), led by how far through the dusk the page is scrolled (0–1). On the way
 * down it only darkens and on the way up it only lightens. The page still half way, it goes on to the
 * look it was going to: led back to the nearer one, it flashed white between two turns of the wheel.
 */
export function nightfall(start: number) {
  let night = Math.round(start);
  /** 1 on the way down, -1 on the way up, and the furthest the page has got that way. */
  let way = 0;
  let far = start;
  /** Where it set out that way from, and how dark it was there. */
  let from = { at: start, night };
  return {
    move(to: number) {
      if (to <= 0 || to >= 1) {
        night = within(to);
        way = night ? 1 : -1;
        far = night;
        from = { at: far, night };
        return night;
      }
      if (!way) way = Math.sign(to - far);
      else if ((to - far) * way < -slack) {
        way = -way;
        from = { at: far, night };
        far = to;
      }
      if ((to - far) * way > 0) far = to;
      if (far === from.at) night = from.night;
      else if (way > 0)
        night =
          from.night + ((1 - from.night) * (far - from.at)) / (1 - from.at);
      else if (way < 0) night = (from.night * far) / from.at;
      return night;
    },
    settle() {
      night = way ? (way > 0 ? 1 : 0) : Math.round(night);
      from = { at: far, night };
      return night;
    },
  };
}

/**
 * How much of the header goes out with the page (its first row, on a phone: styles.css, --header-tucks). Asked for
 * once for each width of the window.
 */
let tucks = { width: -1, by: 0 };
function tucked(header: HTMLElement) {
  if (tucks.width !== window.innerWidth)
    tucks = {
      width: window.innerWidth,
      by: Math.max(0, -parseFloat(getComputedStyle(header).top) || 0),
    };
  return tucks.by;
}

function throughDusk(header: HTMLElement, scrollY: number) {
  const painted = document.querySelector('.home-dusk');
  if (!painted || scrollY <= 0) return 0;
  const dusk = placeOf(painted);
  if (!dusk.height) return 0;
  const bottom = placeOf(header).height - tucked(header) + scrollY;
  const gone = (bottom - dusk.top) / dusk.height;
  return within((gone - darkens.from) / (darkens.to - darkens.from));
}

/**
 * Gives the header its ground for where the page is scrolled, and says what it lies on, until the
 * returned function leaves it as it is on every other page. Come from another page to a section
 * (`landing`: where the page will stand), it has the look of that place at once: gone to by way of the
 * light part, it went from black to grey and back within a moment.
 */
export function followGround(
  header: HTMLElement,
  say: (over: HeaderOver) => void,
  landing?: number,
) {
  const ground = header.querySelector<HTMLElement>('.header-ground');
  let { scrollY } = window;
  /** On the way there, until the glide is over; in the dark it may not have been asked for yet. */
  let bound = landing;
  const where = () => {
    if (glideAhead(0) === undefined && !inDark()) bound = undefined;
    return throughDusk(header, bound ?? soon(scrollY));
  };
  const fall = nightfall(throughDusk(header, bound ?? scrollY));
  let settling = 0;
  let quieting = 0;
  const show = (night: number) => {
    ground?.style.setProperty('opacity', String(within(scrollY / liftPx)));
    ground?.style.setProperty('--night', night.toFixed(3));
    // A glide runs past the dusk in a few frames: what is quiet has its stronger colour from the start.
    const end = glideAhead(Infinity);
    if (
      (night > 0 && night < 1) ||
      (end !== undefined && throughDusk(header, end) !== night)
    )
      header.setAttribute('data-between', '');
    say(night >= 0.5 ? 'dark' : scrollY <= 0 ? 'mist' : 'light');
  };
  const follow = (now: number) => {
    scrollY = now;
    show(fall.move(where()));
    window.clearTimeout(settling);
    window.clearTimeout(quieting);
    settling = window.setTimeout(() => show(fall.settle()), settleMs);
    quieting = window.setTimeout(
      () => header.removeAttribute('data-between'),
      quietMs,
    );
  };
  show(fall.settle());
  const leave = followScroll(follow);
  return () => {
    leave();
    window.clearTimeout(settling);
    window.clearTimeout(quieting);
    header.removeAttribute('data-between');
    ground?.removeAttribute('style');
  };
}
