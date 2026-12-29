/**
 * The page's painted pictures (./paintings): each in a few widths, so every screen gets one that is
 * sharp on it and no larger than it needs. On a screen wider than an ordinary one nothing grows any more:
 * the picture keeps its height and scale and only goes on to both sides, painted there too ("szeroki", and
 * longer still "szerszy", "najszerszy" and "panorama"). For phones there are parts of them ("telefon").
 */
const files = import.meta.glob<string>('./paintings/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** The address of a picture of this width (its pixels). */
export function painted(name: string, width: number) {
  const url = files[`./paintings/${name}-${width}.webp`];
  if (!url) throw new Error(`No painting ${name}-${width}`);
  return url;
}

/** The same picture in several widths, for `srcSet`. */
export const paintedIn = (name: string, widths: readonly number[]) =>
  widths.map((width) => `${painted(name, width)} ${width}w`).join(', ');

/** The dusk the first screen ends in. From where it grows no higher (home.css), it goes on to both sides. */
export const dusk = {
  wide: {
    media: '(min-width: 112.5rem)',
    srcSet: paintedIn('dusk-szeroki', [5360, 8040]),
    sizes: '327.375rem',
  },
  usual: {
    src: painted('dusk', 1760),
    srcSet: paintedIn('dusk', [1760, 2560, 3840]),
    // A phone: two of its pixels and a bit for each of the picture's, as fine as the eye can tell there.
    sizes: '(max-width: 44rem) 36rem, max(102vw, 51rem)',
  },
};

/** The dusk as this screen will show it. */
export function duskPicture() {
  const picture = new Image();
  const { wide, usual } = dusk;
  const { srcSet, sizes } = window.matchMedia(wide.media).matches
    ? wide
    : usual;
  picture.className = 'home-dusk';
  picture.alt = '';
  picture.decoding = 'async';
  picture.sizes = sizes;
  picture.srcset = srcSet;
  return picture;
}

let duskAsked = false;

/** Fetches it, once: the page then comes in with it, on a slow network too. */
export function duskAhead() {
  if (duskAsked || typeof window.matchMedia !== 'function') return;
  duskAsked = true;
  duskPicture();
}
