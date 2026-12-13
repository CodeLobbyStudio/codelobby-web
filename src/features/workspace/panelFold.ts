import { flushSync } from 'react-dom';
import { placeGhost, shoot, type Shot } from './swapMotion';

/*
 * One motion for everything that folds in the editor: the description, the project, the Run panel
 * and the host's grade. The new layout is applied at once and only the way to it is shown:
 *
 * - the grid's tracks go from their old sizes to the new ones, so the neighbours follow the edge;
 * - what a panel shows (its [data-fold] children: its contents, its strip) keeps its own size, so
 *   no text wraps again and nothing sticks out on the way. A side panel is a drawer: both ride on
 *   its moving edge, where „−” turns into the strip's arrow; any other one is covered in place;
 * - the code editor keeps the larger of its two sizes, so it is laid out once;
 * - a panel that folds into its small button shrinks right into it, and grows out of it;
 * - a button that only takes another shape stays one button: its edges go to the new size and its
 *   icons glide to their new places.
 *
 * Turned round in the middle, it goes back from where it is.
 */

const cover = { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
// A drawer goes a long way: it starts gently, and the wide one takes a little longer.
const drawer = (way: number) => ({
  duration: way > 300 ? 420 : 360,
  easing: 'cubic-bezier(0.3, 0, 0.1, 1)',
});
const drawerLeave = { duration: 220, easing: 'linear' };
const drawerEnter = { duration: 260, easing: 'linear' };
const leave = { duration: 140, easing: 'ease-out' };
const enter = { duration: 240, delay: 110, easing: 'ease-out' };

export function motionReduced() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

type Tracks = { gridTemplateColumns: string; gridTemplateRows: string };

function tracksOf(grid: HTMLElement): Tracks {
  const { gridTemplateColumns, gridTemplateRows } = getComputedStyle(grid);
  return { gridTemplateColumns, gridTemplateRows };
}

/** Both lists with as many tracks (a missing one is 0 wide), so the browser can go between them. */
function matched(from: string, to: string) {
  const lists = [from.split(' '), to.split(' ')];
  const count = Math.max(lists[0].length, lists[1].length);
  return lists.map((list) =>
    [...list, ...Array<string>(count - list.length).fill('0px')].join(' '),
  );
}

function isShown(element: HTMLElement | null | undefined) {
  return !!element && element.getClientRects().length > 0;
}

function rectOf(element: HTMLElement | null | undefined) {
  return element && isShown(element)
    ? element.getBoundingClientRect()
    : undefined;
}

function layersOf(box: HTMLElement | null) {
  return [...(box?.children ?? [])].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.dataset.fold !== undefined,
  );
}

function putStyle(
  element: HTMLElement | SVGElement,
  style: Record<string, string>,
) {
  for (const [name, value] of Object.entries(style))
    element.style.setProperty(name, value);
}

function dropStyle(element: HTMLElement | SVGElement, names: string[]) {
  for (const name of names) element.style.removeProperty(name);
}

const px = (value: number) => `${value}px`;

type Shape = {
  rect: DOMRect;
  parts: Map<HTMLElement | SVGElement, { rect: DOMRect; opacity: number }>;
};

/** Where a button's edges and everything in it are (seen midway when a fold turns back). */
function shapeOf(
  button: HTMLElement | null,
  midway: boolean,
): Shape | undefined {
  const rect = rectOf(button);
  if (!button || !rect) return undefined;
  const parts: Shape['parts'] = new Map();
  for (const part of button.children)
    if (
      (part instanceof HTMLElement || part instanceof SVGElement) &&
      part.getClientRects().length > 0
    )
      parts.set(part, {
        rect: part.getBoundingClientRect(),
        opacity: midway ? Number(getComputedStyle(part).opacity) : 1,
      });
  return { rect, parts };
}

/** The fold on its way: whose it is, and how to end it at once. */
let current: { box: HTMLElement | null; end: () => void } | null = null;

export function foldPanel({
  grid,
  box: findBox,
  seat: findSeat = () => null,
  code,
  reshaped: findReshaped = () => null,
  swaps = () => [],
  apply,
}: {
  /** The grid whose tracks the fold changes. */
  grid: HTMLElement;
  /** The panel that folds (asked again after the change: it may come with it). */
  box: () => HTMLElement | null;
  /** The small button the panel folds into, when it has one. */
  seat?: () => HTMLElement | null;
  /** The code editor, laid out only once. */
  code: HTMLElement | null;
  /** A button standing on the panel's bottom left corner that takes another shape with it. */
  reshaped?: () => HTMLElement | null;
  /** Other things that change with it: the old ones dissolve in place, the new ones come in. */
  swaps?: () => HTMLElement[];
  /** The change itself. */
  apply: () => void;
}) {
  const boxBefore = findBox();
  const active = document.activeElement;
  const held =
    active instanceof HTMLElement &&
    (boxBefore?.contains(active) || findSeat()?.contains(active));
  const change = () => {
    flushSync(apply);
  };
  /** The keyboard stays with the panel: on the control that undoes what was just done. */
  const keepFocus = () => {
    if (!held) return;
    const box = findBox();
    const seat = findSeat();
    const gone =
      !active.isConnected ||
      !!active.closest('[hidden]') ||
      (box?.contains(active) && !!seat && !seat.hidden && isShown(seat));
    if (!gone) return;
    const place = seat && !seat.hidden && isShown(seat) ? seat : box;
    [...(place?.querySelectorAll<HTMLElement>('[data-fold-toggle]') ?? [])]
      .find((toggle) => !toggle.closest('[hidden]') && isShown(toggle))
      ?.focus({ preventScroll: true });
  };
  if (typeof grid.animate !== 'function' || motionReduced()) {
    current?.end();
    change();
    keepFocus();
    return;
  }

  /*
   * Everything is read in two goes, before the change and after it, and only then written: each
   * reading after a writing would make the browser work out the whole page's styles again.
   */
  const turning = !!current && current.box === boxBefore;
  const midway = turning ? boxBefore?.getBoundingClientRect() : undefined;
  // In a window where the page itself scrolls (a narrow or a low one) it gets shorter for a moment,
  // while its new layout is read: kept as long as it was, its scroll is not cut by that.
  const { body } = document;
  if (window.scrollY > 0)
    body.style.minHeight = px(document.documentElement.scrollHeight);
  if (!turning) current?.end();
  const from = tracksOf(grid);
  const before = layersOf(boxBefore);
  const look = new Map(
    before.map((layer) => [
      layer,
      turning ? Number(getComputedStyle(layer).opacity) : layer.hidden ? 0 : 1,
    ]),
  );
  const shapeBefore = shapeOf(findReshaped(), turning);
  current?.end();
  const sizes = new Map(
    before
      .filter((layer) => !layer.hidden)
      .map((layer) => [layer, layer.getBoundingClientRect()]),
  );
  const seatBefore = rectOf(findSeat());
  const wholeBefore = rectOf(boxBefore);
  const codeBefore = rectOf(code);
  const old = swaps()
    .filter(isShown)
    .map((element): [HTMLElement, Shot] => [element, shoot(element)]);
  for (const layer of before) if (layer.hidden) dropStyle(layer, ['width']);

  change();

  const box = findBox();
  const seat = findSeat();
  const layers = layersOf(box);
  const to = tracksOf(grid);
  for (const layer of layers)
    if (!layer.hidden) sizes.set(layer, layer.getBoundingClientRect());
  const seatAfter = rectOf(seat);
  const wholeAfter = rectOf(box);
  const codeAfter = rectOf(code);
  const frame = grid.getBoundingClientRect();
  const reshaped = findReshaped();
  const shapeAfter = shapeOf(reshaped, false);
  const now = new Map(
    swaps()
      .filter(isShown)
      .map((element) => [element, element.getBoundingClientRect()]),
  );

  // The panel's width on the way, when it opens to the side.
  const start = (midway ?? wholeBefore)?.width ?? 0;
  const goal = wholeAfter?.width ?? 0;
  const sideways = layers.length > 1 && Math.abs(goal - start) >= 1;
  const slide = sideways ? drawer(Math.abs(goal - start)) : cover;

  const animations: Animation[] = [];
  const cleanups: (() => void)[] = [];
  const play = (
    element: HTMLElement | SVGElement,
    frames: PropertyIndexedKeyframes,
    timing: KeyframeAnimationOptions,
  ) => {
    const animation = element.animate(frames, { ...timing, fill: 'both' });
    animations.push(animation);
    return animation;
  };

  const tracks: PropertyIndexedKeyframes = {};
  for (const name of ['gridTemplateColumns', 'gridTemplateRows'] as const)
    if (from[name] !== to[name]) tracks[name] = matched(from[name], to[name]);
  const main = play(grid, tracks, slide);

  if (code && codeBefore && codeAfter) {
    putStyle(code, {
      flex: 'none',
      width: px(Math.max(codeBefore.width, codeAfter.width)),
      height: px(Math.max(codeBefore.height, codeAfter.height)),
    });
    cleanups.push(() => dropStyle(code, ['flex', 'width', 'height']));
  }

  if (box) {
    box.dataset.folding = '';
    cleanups.push(() => {
      delete box.dataset.folding;
    });
  }
  for (const layer of layers) {
    const size = sizes.get(layer);
    if (size)
      putStyle(layer, { width: px(size.width), height: px(size.height) });
    cleanups.push(() => {
      dropStyle(layer, ['height']);
      // Hidden text keeps its width: shown again, it does not wrap again.
      if (!layer.hidden) dropStyle(layer, ['width']);
    });
    // Two looks (contents, strip) change places; a single one (Run) is only covered.
    if (layers.length > 1)
      play(
        layer,
        { opacity: [look.get(layer) ?? 0, layer.hidden ? 0 : 1] },
        sideways
          ? layer.hidden
            ? drawerLeave
            : drawerEnter
          : layer.hidden
            ? leave
            : enter,
      );
    if (sideways) {
      // Kept as far from the moving edge as it is at rest, in the panel's width it belongs to.
      const home = (layer.hidden ? wholeBefore?.width : goal) ?? goal;
      play(layer, { translate: [px(start - home), px(goal - home)] }, slide);
    }
  }

  const sits = !!seatAfter;
  const whole = sits ? wholeBefore : wholeAfter;
  const small = sits ? seatAfter : seatBefore;
  if (box && seat && whole && small && sits !== !!seatBefore) {
    /*
     * Into the small button, or out of it: the panel lies over the card with its bottom left corner
     * on the button's and goes between the two sizes. Its header keeps its width and rides on the
     * top edge, so the panel's name ends up right where the button has it.
     */
    putStyle(box, {
      position: 'absolute',
      left: px(whole.left - frame.left),
      bottom: px(frame.bottom - whole.bottom),
      margin: '0',
    });
    cleanups.push(() =>
      dropStyle(box, ['position', 'left', 'bottom', 'margin']),
    );
    seat.dataset.folding = '';
    putStyle(seat, {
      position: 'absolute',
      // Its grid column belongs to a grid it is not placed by any more.
      'grid-area': 'auto',
      left: px(small.left - frame.left),
      bottom: px(frame.bottom - small.bottom),
      width: px(small.width),
    });
    cleanups.push(() => {
      delete seat.dataset.folding;
      dropStyle(seat, ['position', 'grid-area', 'left', 'bottom', 'width']);
    });
    const header = box.querySelector<HTMLElement>('[data-fold-header]');
    if (header) {
      putStyle(header, { width: px(whole.width) });
      cleanups.push(() => dropStyle(header, ['width']));
    }
    const start = midway ?? (sits ? whole : small);
    const end = sits ? small : whole;
    play(
      box,
      {
        width: [px(start.width), px(end.width)],
        height: [px(start.height), px(end.height)],
      },
      slide,
    );
    // An upright button (the project hidden too) has no name to meet: the panel fades whole.
    const parts =
      small.height > small.width
        ? box.querySelectorAll<HTMLElement>(':scope > *')
        : box.querySelectorAll<HTMLElement>('[data-fold-fade]');
    for (const part of parts)
      play(part, { opacity: sits ? [1, 0] : [0, 1] }, sits ? leave : enter);
    play(seat, { opacity: sits ? [0, 1] : [1, 0] }, sits ? enter : leave);
    // The button rides on the panel's top edge, name over name.
    const lift = (rect: DOMRect) => `0 ${px(small.height - rect.height)}`;
    play(seat, { translate: [lift(start), lift(end)] }, slide);
  }

  if (reshaped && shapeBefore && shapeAfter) {
    const old = shapeBefore.rect;
    const now = shapeAfter.rect;
    putStyle(reshaped, { position: 'relative', overflow: 'clip' });
    cleanups.push(() => dropStyle(reshaped, ['position', 'overflow']));
    play(
      reshaped,
      {
        width: [px(old.width), px(now.width)],
        height: [px(old.height), px(now.height)],
      },
      slide,
    );
    // Its bottom left corner stands still, so everything in it is placed from there.
    const from = (rect: DOMRect, button: DOMRect) => ({
      left: rect.left - button.left,
      right: rect.right - button.left,
      bottom: button.bottom - rect.bottom,
    });
    const parts = [
      ...new Set([...shapeBefore.parts.keys(), ...shapeAfter.parts.keys()]),
    ].map((part) => {
      const was = shapeBefore.parts.get(part);
      const is = shapeAfter.parts.get(part);
      return {
        part,
        was: was && from(was.rect, old),
        is: is && from(is.rect, now),
        opacity: was?.opacity ?? 0,
      };
    });
    // The first icon that stays wipes the name away as it comes over it, and uncovers it on the
    // way back.
    const icon = parts.find(
      ({ was, is, opacity }) => was && is && opacity === 1,
    );
    for (const { part, was, is, opacity } of parts) {
      const place = is ?? was;
      if (!place) continue;
      putStyle(part, {
        position: 'absolute',
        left: px(place.left),
        bottom: px(place.bottom),
        ...(is ? {} : { display: 'block' }),
      });
      cleanups.push(() =>
        dropStyle(part, ['position', 'left', 'bottom', 'display']),
      );
      if (was && is)
        play(
          part,
          {
            translate: [
              `${px(was.left - is.left)} ${px(is.bottom - was.bottom)}`,
              '0px 0px',
            ],
          },
          slide,
        );
      if (opacity === (is ? 1 : 0)) continue;
      play(
        part,
        { opacity: [opacity, is ? 1 : 0] },
        is ? { ...enter, delay: 0 } : leave,
      );
      if (icon?.was && icon.is)
        play(
          part,
          {
            clipPath: [icon.was, icon.is].map(
              ({ left }) => `inset(0 ${px(place.right - left)} 0 0)`,
            ),
          },
          slide,
        );
    }
  }

  for (const [element, shot] of old) {
    const next = now.get(element);
    now.delete(element);
    if (
      next &&
      Math.abs(next.width - shot.rect.width) < 1 &&
      Math.abs(next.height - shot.rect.height) < 1
    )
      continue;
    const ghost = placeGhost(shot);
    const fade = ghost.animate({ opacity: [1, 0] }, leave);
    fade.onfinish = fade.oncancel = () => ghost.remove();
    if (next) play(element, { opacity: [0, 1] }, enter);
  }
  for (const element of now.keys()) play(element, { opacity: [0, 1] }, enter);

  const end = () => {
    if (current?.end !== end) return;
    current = null;
    for (const cleanup of cleanups) cleanup();
    for (const animation of animations) animation.cancel();
  };
  current = { box, end };
  main.onfinish = end;
  // The old sizes are back (the motion's first frame), and the page with them.
  body.style.removeProperty('min-height');

  // The editor fits its new size in the first frame; the motion starts from the next one, whole.
  for (const animation of animations) animation.pause();
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (current?.end === end)
        for (const animation of animations) animation.play();
    }),
  );
  keepFocus();
}
