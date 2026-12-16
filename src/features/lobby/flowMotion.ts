/*
 * Płynne przesuwanie formularza, gdy coś w nim rośnie albo maleje (nowa
 * pozycja listy, rozwinięty wzorzec). Technika FLIP: położenia mierzymy raz
 * przed zmianą i raz po niej, a ruch rysuje sam transform, więc przeglądarka
 * nie przelicza układu długiego formularza w każdej klatce.
 */

import './flow-motion.css';

/** A long, soft settle: things glide in and slow down gently at the end. */
const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Moves and the entrance of new content: one timing for the whole form. */
export const moveTiming: KeyframeAnimationOptions = { duration: 380, easing };
export const enterTiming: KeyframeAnimationOptions = { duration: 380, easing };

/**
 * Folding something away (a closed reference, a removed item): a little quicker, easing in
 * and out, so it starts gently and does not linger.
 */
export const foldTiming: KeyframeAnimationOptions = {
  duration: 300,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

/** New content rises into its place, the way a new list item does. */
export const enterKeyframes: Keyframe[] = [
  { opacity: 0, transform: 'translateY(-0.5rem) scale(0.98)' },
  { opacity: 1, transform: 'none' },
];

/**
 * A new table row unfolds from its top edge while what is below slides down to make room:
 * no scaling, so its cells stay in their columns.
 */
export const unfoldKeyframes: Keyframe[] = [
  {
    opacity: 0,
    transform: 'translateY(-0.35rem)',
    clipPath: 'inset(0 0 100% 0)',
  },
  { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' },
];

export type FlowTops = Map<HTMLElement, number>;

const moving = new WeakMap<Element, Animation>();

export function canAnimate(element: Element) {
  return (
    typeof element.animate === 'function' &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Elements whose place can change when the list changes: the list's own
 * children and, level by level up to the page, the siblings of each block
 * that contains it. Blocks around the list only grow, so they keep their top.
 * The page's shell itself is never moved, only what is in it: it holds the
 * sticky header, which a move of the shell would take along (it jumped back
 * once the move ended).
 */
export function flowElements(list: Element) {
  const elements: HTMLElement[] = [];
  for (
    let level: Element | null = list;
    level && !level.matches('.account-route, body');
    level = level.parentElement
  ) {
    for (const child of Array.from(level.children)) {
      if (child instanceof HTMLElement) elements.push(child);
    }
    if (level.matches('.site-shell')) break;
  }
  return elements;
}

function movable(element: HTMLElement) {
  const { position, display } = getComputedStyle(element);
  // No box of its own (hidden, or only a wrapper): it stays at the window's top whatever happens,
  // and what is in it would be moved the more for that.
  if (display === 'none' || display === 'contents') return false;
  return position !== 'sticky' && position !== 'fixed';
}

/**
 * Each element's own share of a move. The flow holds blocks inside blocks (a card inside
 * the list inside the section), and a transform moves everything inside it, so an element
 * moves only by what its moving ancestors do not move it already. Without this a change
 * that shifts the whole page (the browser pulling the scroll back when the page gets
 * shorter at its bottom) would move nested blocks many times over.
 */
function ownMoves(moves: Map<HTMLElement, number>) {
  const own = new Map<HTMLElement, number>();
  for (const [element, move] of moves) {
    let parent = element.parentElement;
    while (parent && !moves.has(parent as HTMLElement)) {
      parent = parent.parentElement;
    }
    own.set(element, move - (parent ? moves.get(parent as HTMLElement)! : 0));
  }
  return own;
}

/**
 * How far the page pulls its scroll back once it gets shorter by height: when scrolled near
 * the bottom, everything on screen goes down by that much.
 */
export function pullBackOf(height: number) {
  const page = document.scrollingElement;
  if (!page) return 0;
  const most = page.scrollHeight - page.clientHeight;
  // A page kept long enough for where it is scrolled (usePanelSwitch) gets shorter only by what it
  // has over that room.
  const held =
    parseFloat(
      document
        .querySelector<HTMLElement>('.site-shell')
        ?.style.getPropertyValue('--held-scroll') ?? '',
    ) || 0;
  const shorter =
    held > 0 ? Math.min(height, Math.max(0, most - held)) : height;
  return Math.max(0, page.scrollTop - (most - shorter));
}

/**
 * Something is about to go from the page and make it shorter by this much. Scrolled near its
 * bottom, the page would be pulled up to its new end, and all that stays would slide down under the
 * person's eyes. It is kept long enough instead (the room lies between the panel and the footer,
 * as in usePanelSwitch), so only what is below moves; the room goes as the page is scrolled up.
 * `at`: where the page is to stand (as it is scrolled now).
 */
export function keepPlace(
  shorter: number,
  at = document.scrollingElement?.scrollTop ?? 0,
) {
  const page = document.scrollingElement;
  const shell = document.querySelector<HTMLElement>('.site-shell');
  if (!page || !shell) return;
  const place = Math.ceil(at - 0.5);
  // As it is laid out: what still moves (held at the end of a fold) does not make it longer.
  const most = shell.offsetHeight - page.clientHeight;
  if (place <= Math.max(most - shorter, heldIn(shell))) return;
  shell.style.setProperty(heldScroll, `${place}px`);
  // Also when the room was given by the section's switch: that one gives back only its own.
  window.addEventListener('scroll', giveRoomBack, { passive: true });
}

const heldScroll = '--held-scroll';

function heldIn(shell: HTMLElement) {
  return parseFloat(shell.style.getPropertyValue(heldScroll)) || 0;
}

function giveRoomBack() {
  const shell = document.querySelector<HTMLElement>('.site-shell');
  const held = shell ? heldIn(shell) : 0;
  // Under „Wylogować się?” the page waits as it was left.
  if (held > 0 && document.querySelector('[data-covered]')) return;
  const top = Math.max(0, Math.ceil(window.scrollY));
  if (top > 0 && top < held) shell!.style.setProperty(heldScroll, `${top}px`);
  else if (top === 0) shell?.style.removeProperty(heldScroll);
  if (top === 0 || !held) window.removeEventListener('scroll', giveRoomBack);
}

export type FrameHeights = Map<HTMLElement, number>;

function transparent(color: string) {
  return !color || color === 'transparent' || /^rgba\(.*,\s*0\)$/.test(color);
}

/**
 * Frames around a list: the blocks from it up to the page that draw a box (a border or a
 * background), like the card and the section holding it. Their own bottom edge moves
 * when the list grows or shrinks, and transforms cannot move just that edge.
 */
function framesAround(list: Element) {
  const frames: HTMLElement[] = [];
  for (
    let level: Element | null = list;
    // Not the page's shell (its edge is the page's end): it is not moved with the rest (it
    // holds the sticky header), so cutting its edge would hide what is moved below it.
    level && !level.matches('.account-route, .site-shell, body');
    level = level.parentElement
  ) {
    if (!(level instanceof HTMLElement)) continue;
    const style = getComputedStyle(level);
    if (
      parseFloat(style.borderBottomWidth) > 0 ||
      !transparent(style.backgroundColor)
    ) {
      frames.push(level);
    }
  }
  return frames;
}

/** How tall the frames around the list are now. */
export function measureFrames(list: Element): FrameHeights {
  const heights: FrameHeights = new Map();
  for (const frame of framesAround(list)) {
    heights.set(frame, frame.getBoundingClientRect().height);
  }
  return heights;
}

/**
 * What is measured with this element hidden for a moment, before anything is drawn (the scroll is
 * kept where it was). One with a code editor in it is taken out of the way without being taken
 * apart: `display: none` would have the browser lay the whole editor out again afterwards.
 */
function without<T>(element: HTMLElement, measure: () => T) {
  const page = document.scrollingElement;
  const scroll = page?.scrollTop;
  const { style } = element;
  const { display, position, contentVisibility } = style;
  if (element.querySelector('.monaco-editor')) {
    style.position = 'absolute';
    style.contentVisibility = 'hidden';
  } else style.display = 'none';
  const measured = measure();
  style.display = display;
  style.position = position;
  style.contentVisibility = contentVisibility;
  if (page && scroll !== undefined && page.scrollTop !== scroll) {
    page.scrollTop = scroll;
  }
  return measured;
}

/** Where everything around the list will be once this element is gone, and its frames' heights. */
export function flowWithout(element: HTMLElement, list: Element) {
  return without(element, () => ({
    tops: measureFlow(list),
    frames: measureFrames(list),
  }));
}

const edges = new WeakMap<Element, () => void>();

const pseudoAnimations =
  typeof KeyframeEffect !== 'undefined' &&
  'pseudoElement' in KeyframeEffect.prototype;

/** The plain colour a box lies on; undefined when it is not one plain colour. */
function colorAround(box: HTMLElement) {
  for (let level = box.parentElement; level; level = level.parentElement) {
    const { backgroundColor, backgroundImage } = getComputedStyle(level);
    if (backgroundImage !== 'none') return undefined;
    if (!transparent(backgroundColor))
      return /^rgb\(/.test(backgroundColor) ? backgroundColor : undefined;
  }
  return undefined;
}

/** One frame's edge to move: all that has to be read from the page for it. */
type EdgeMove = {
  frame: HTMLElement;
  from: number;
  to: number;
  radius: string;
  border: string;
  color: string;
  around?: string;
  /** How much more the cover takes, for what is drawn outside the box (a shadow), in px. */
  below: number;
  aside: number;
};

/** Reads all that moving the bottom edge of one box (an unfolding card) takes; see moveEdge. */
export function readEdge(
  frame: HTMLElement,
  from: number,
  to: number,
): EdgeMove {
  const style = getComputedStyle(frame);
  const shadow = !!style.boxShadow && style.boxShadow !== 'none';
  return {
    frame,
    from,
    to,
    radius: style.borderBottomLeftRadius,
    border: style.borderBottomWidth,
    color: style.borderBottomColor,
    around: pseudoAnimations ? colorAround(frame) : undefined,
    below: shadow ? 40 : 1,
    aside: shadow ? 12 : 0,
  };
}

const edgeProperties = [
  '--flow-border',
  '--flow-color',
  '--flow-radius',
  '--flow-around',
  '--flow-cover',
  '--flow-side',
];

/**
 * Moves the bottom of a frame from `from` px above the end of its box to `to` px above it. What is
 * under the moving edge is covered with the colour the frame lies on, and the edge itself (round
 * corners, border) is drawn at the top of that cover: one piece (::after), moved by its transform
 * alone. The graphics card moves it, as it moves everything that slides along with it, so they
 * never come apart and a busy page does not hold them; nothing is laid out or painted on the way.
 *
 * A negative `from`: the frame has got shorter already, and its bottom comes up from where it was.
 * What it has lost is drawn under it (::before, under what is in the frame) and covered so.
 *
 * On anything but a plain colour the frame is cut off instead (clip-path), which looks the same
 * and is painted in every frame.
 */
export function moveEdge(
  { frame, from, to, radius, border, color, around, below, aside }: EdgeMove,
  timing: KeyframeAnimationOptions,
) {
  edges.get(frame)?.();
  const longer = Math.min(from, to) < 0;
  // Longer than its box, a frame can only be drawn on; one with a border would show it twice.
  if (longer && (!around || parseFloat(border) > 0)) return [];
  const { style, classList } = frame;
  style.setProperty('--flow-border', border);
  style.setProperty('--flow-color', color);
  style.setProperty('--flow-radius', radius);
  const animations: Animation[] = [];
  const slide = () =>
    animations.push(
      frame.animate(
        [
          { transform: `translateY(${-from}px)` },
          { transform: `translateY(${-to}px)` },
        ],
        { ...timing, pseudoElement: '::after' },
      ),
    );
  const names = ['flow-frame'];
  if (around) {
    style.setProperty('--flow-around', around);
    style.setProperty(
      '--flow-cover',
      `${Math.ceil(Math.max(Math.abs(from), Math.abs(to))) + below}px`,
    );
    style.setProperty('--flow-side', `${aside}px`);
    names.push('flow-cover');
    if (longer) names.push('flow-longer');
    classList.add(...names);
    slide();
  } else {
    classList.add(...names);
    const clip = (by: number) => `inset(0 0 ${by}px 0 round ${radius})`;
    animations.push(
      frame.animate([{ clipPath: clip(from) }, { clipPath: clip(to) }], timing),
    );
    if (pseudoAnimations) slide();
  }
  const stop = () => {
    if (edges.get(frame) !== stop) return;
    edges.delete(frame);
    for (const animation of animations) animation.cancel();
    classList.remove(...names);
    for (const name of edgeProperties) style.removeProperty(name);
  };
  edges.set(frame, stop);
  // A held move (fill: forwards) ends when the change is made (stopFrames).
  if (timing.fill !== 'forwards') {
    animations[0].addEventListener('finish', stop);
  }
  return animations;
}

/** Ends the edge move of one box. */
export function stopFrame(frame: Element) {
  edges.get(frame)?.();
}

/** Ends the edge moves of the frames around the list, in the frame the change is made. */
export function stopFrames(list: Element) {
  for (let level: Element | null = list; level; level = level.parentElement)
    stopFrame(level);
}

/** The frames' edges, read first and moved then: a read between two writes is paid for twice. */
function moveEdges(moves: EdgeMove[], timing: KeyframeAnimationOptions) {
  return moves.flatMap((move) => moveEdge(move, timing));
}

/** After the change: frames that grew bring their bottom down to the new end. */
export function playFrames(
  before: FrameHeights,
  timing: KeyframeAnimationOptions = moveTiming,
): Animation[] {
  return moveEdges(grownFrames(before), timing);
}

function grownFrames(before: FrameHeights) {
  const moves: EdgeMove[] = [];
  for (const [frame, height] of before) {
    if (!frame.isConnected) continue;
    const grown = frame.getBoundingClientRect().height - height;
    if (Math.abs(grown) > 0.5) moves.push(readEdge(frame, grown, 0));
  }
  return moves;
}

/**
 * Before a change that has to wait for its end (content folding away): frames that will
 * get shorter bring their bottom up to where it will be, and hold it there.
 */
export function holdFrames(
  after: FrameHeights,
  timing: KeyframeAnimationOptions = foldTiming,
): Animation[] {
  return moveEdges(shrinkingFrames(after), { ...timing, fill: 'forwards' });
}

function shrinkingFrames(after: FrameHeights) {
  const moves: EdgeMove[] = [];
  for (const [frame, height] of after) {
    const shrunk = frame.getBoundingClientRect().height - height;
    if (shrunk <= 0.5) continue;
    const edge = readEdge(frame, 0, shrunk);
    // Folded to nothing, its round bottom would come out over its own top: it is cut off there.
    moves.push(height > 0 ? edge : { ...edge, around: undefined });
  }
  return moves;
}

/** Where everything around the list is drawn now, moves still running included. */
export function measureFlow(list: Element | null): FlowTops | null {
  if (!list || !canAnimate(list)) return null;
  const tops: FlowTops = new Map();
  for (const element of flowElements(list)) {
    tops.set(element, element.getBoundingClientRect().top);
  }
  return tops;
}

/**
 * After the change: everything that moved slides from its old place to the new one, and so do the
 * bottom edges of the frames around (given how tall they were).
 */
export function playFlow(
  list: Element,
  tops: FlowTops,
  timing: KeyframeAnimationOptions = moveTiming,
  frames?: FrameHeights,
): Animation[] {
  stopFrames(list);
  const elements = flowElements(list);
  // Measure the new layout without the moves still running.
  for (const element of elements) moving.get(element)?.cancel();

  const moves = new Map<HTMLElement, number>();
  for (const element of elements) {
    const before = tops.get(element);
    if (before === undefined || !movable(element)) continue;
    moves.set(element, before - element.getBoundingClientRect().top);
  }
  const edgeMoves = frames ? grownFrames(frames) : [];
  const animations: Animation[] = [];
  for (const [element, offset] of ownMoves(moves)) {
    if (Math.abs(offset) < 0.5) continue;
    animations.push(slideFrom(element, offset, timing));
  }
  animations.push(...moveEdges(edgeMoves, timing));
  return animations;
}

/** Moves still running from further down than where they end. */
let comingUp = 0;

/**
 * What still comes up from further down, the footer last, does not make the page longer meanwhile:
 * scrolled to that end, the page would jump back up once it is gone.
 */
function keepPageEnd(animation: Animation) {
  const shell = document.querySelector<HTMLElement>('.site-shell');
  if (!shell) return;
  comingUp += 1;
  shell.style.overflowY = 'clip';
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    comingUp -= 1;
    if (!comingUp) shell.style.removeProperty('overflow-y');
  };
  animation.addEventListener('finish', end);
  animation.addEventListener('cancel', end);
}

/** Slides an element from `offset` px away to its place. */
function slideFrom(
  element: HTMLElement,
  offset: number,
  timing: KeyframeAnimationOptions,
) {
  const animation = element.animate(
    [{ transform: `translateY(${offset}px)` }, { transform: 'none' }],
    timing,
  );
  moving.set(element, animation);
  animation.addEventListener('finish', () => {
    if (moving.get(element) === animation) moving.delete(element);
  });
  if (offset > 0) keepPageEnd(animation);
  return animation;
}

/** How far from its place an element is drawn now (a slide still running). */
function drawnAway(element: HTMLElement) {
  if (moving.get(element)?.playState !== 'running') return 0;
  const { transform } = getComputedStyle(element);
  return transform === 'none' ? 0 : new DOMMatrix(transform).m42;
}

const resizes = new WeakMap<Element, { from: number; animation: Animation }>();

/** How far from its place a block's bottom edge is drawn now (a playResize still running). */
export function resizeLeft(box: Element) {
  const resize = resizes.get(box);
  if (resize?.animation.playState !== 'running') return 0;
  const progress = resize.animation.effect?.getComputedTiming().progress ?? 1;
  return resize.from * (1 - progress);
}

/**
 * A block that has just changed its height by `-from` px (it was `from` px taller): what is under it
 * and the edges around go from where they were to their new places. The block itself may be full of
 * anything (a step of the wizard with its editors): it is laid out once, at its new height, and
 * only what is around it moves.
 * `footerWas`: where the page's footer stood before (its offsetTop). It does not always go as far
 * as the block: on a page shorter than the window, or kept long (keepPlace), it may stay.
 */
export function playResize(
  box: HTMLElement,
  from: number,
  timing: KeyframeAnimationOptions,
  footerWas?: number,
): Animation[] {
  const below: HTMLElement[] = [];
  const around = framesAround(box);
  for (
    let level: Element = box;
    level.parentElement && !level.matches('.site-shell, .account-route, body');
    level = level.parentElement
  )
    for (
      let next = level.nextElementSibling;
      next;
      next = next.nextElementSibling
    )
      if (next instanceof HTMLElement && !next.hidden && movable(next))
        below.push(next);
  const edgeMoves = around.map((frame) => readEdge(frame, -from, 0));
  if (from < 0 && !around.includes(box)) {
    // Grown: what the buttons under it have not made room for yet is not seen under them, nor
    // beside them (the step comes in from the side), as far as the panel goes.
    const panel = around[0]?.getBoundingClientRect().left;
    const room =
      panel === undefined ? 0 : box.getBoundingClientRect().left - panel;
    edgeMoves.push({
      ...readEdge(box, -from, 0),
      aside: Math.max(0, Math.min(24, Math.floor(room))),
    });
  }
  const ways = below.map((element) =>
    footerWas !== undefined && element.matches('.site-footer')
      ? footerWas - element.offsetTop + drawnAway(element)
      : from,
  );
  for (const element of below) moving.get(element)?.cancel();
  const animations = [
    ...below.flatMap((element, index) =>
      Math.abs(ways[index]!) < 0.5
        ? []
        : slideFrom(element, ways[index]!, timing),
    ),
    ...moveEdges(edgeMoves, timing),
  ];
  if (animations[0]) resizes.set(box, { from, animation: animations[0] });
  return animations;
}

/**
 * Before a change that has to wait for its end (content folding away): moves everything
 * from where it is to moveOf(element) and holds it there, and the bottom edges of the frames
 * around likewise (given how tall they will be). Cancel the returned animations once the change is
 * made, in the same frame.
 */
export function holdFlow(
  list: Element,
  moveOf: (element: HTMLElement) => number,
  timing: KeyframeAnimationOptions = foldTiming,
  frames?: FrameHeights,
): Animation[] {
  const moves = new Map<HTMLElement, number>();
  for (const element of flowElements(list)) {
    if (movable(element)) moves.set(element, moveOf(element));
  }
  const edgeMoves = frames ? shrinkingFrames(frames) : [];
  const animations: Animation[] = [];
  for (const [element, offset] of ownMoves(moves)) {
    if (Math.abs(offset) < 0.5) continue;
    moving.get(element)?.cancel();
    const animation = element.animate(
      [{ transform: 'none' }, { transform: `translateY(${offset}px)` }],
      { ...timing, fill: 'forwards' },
    );
    // The next playFlow (ListMotion's, once the change is made) drops the hold.
    moving.set(element, animation);
    animations.push(animation);
  }
  animations.push(...moveEdges(edgeMoves, { ...timing, fill: 'forwards' }));
  return animations;
}
