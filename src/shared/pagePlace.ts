/**
 * Where things stand on the page, for what goes along with the scrolling.
 *
 * Asked where an element is, the browser first finishes the layout of the whole page; asked in turns
 * with something being changed, it does so again and again within one frame. Here the scroll is read
 * once for everyone who follows it, and a place is measured once, until something changes its size.
 */
type Follower = (scrollY: number, windowHeight: number) => void;

const followers = new Set<Follower>();
let places = new WeakMap<Element, { top: number; height: number }>();
let pageHeight: number | undefined;
let sizes: ResizeObserver | undefined;

const forget = () => {
  places = new WeakMap();
  pageHeight = undefined;
};
const tell = () => {
  const { scrollY, innerHeight } = window;
  for (const follower of followers) follower(scrollY, innerHeight);
};
const resized = () => {
  forget();
  tell();
};

/** Calls with every move of the page and every change of the window's size, until taken back. */
export function followScroll(follower: Follower) {
  if (!followers.size) {
    window.addEventListener('scroll', tell, { passive: true });
    window.addEventListener('resize', resized);
    if (typeof ResizeObserver !== 'undefined') {
      sizes = new ResizeObserver(forget);
      sizes.observe(document.body);
    }
  }
  followers.add(follower);
  return () => {
    followers.delete(follower);
    if (followers.size) return;
    window.removeEventListener('scroll', tell);
    window.removeEventListener('resize', resized);
    sizes?.disconnect();
    sizes = undefined;
    forget();
  };
}

/** The element's top from the top of the page, and its height. Not for what is moved by a transform. */
export function placeOf(element: Element) {
  const known = places.get(element);
  if (known) return known;
  const { top, height } = element.getBoundingClientRect();
  const place = { top: top + window.scrollY, height };
  // Without the news that something has changed its size nothing measured can be kept.
  if (sizes) places.set(element, place);
  return place;
}

/** How tall the whole page is. */
export function heightOfPage() {
  if (pageHeight !== undefined) return pageHeight;
  const { scrollHeight } = document.documentElement;
  if (sizes) pageHeight = scrollHeight;
  return scrollHeight;
}
