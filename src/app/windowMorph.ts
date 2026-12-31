/**
 * The page changes in which a row opens into its page and closes back into the row (View
 * Transitions; the names and the fading are in lobby-showcase.css): a row of „Moje lobby” into
 * that lobby, a row of a lobby's results into that solution. The same way the light base under the
 * home page's last two buttons opens into the lobby section's panel (home.css).
 *
 * The row turns into the cards of the page it opens. Where there are two of them it parts into
 * two: each is a card of its own all the way, with its own four corners and what is under them in
 * between. At the row's end they look just like the row: its colour, its corners (square ones for
 * a row from the middle of a list) and nothing between them.
 */

/** The cards of the page a row opens into, by the kind of the page change (TransitionKind). */
const cardsOf: Partial<Record<string, readonly string[]>> = {
  'page-transition-review': [
    '.workspace-ide-layout > .workspace-brief',
    '.workspace-ide-layout > .workspace-main',
  ],
  'page-transition-room': ['.lobby-room-panel > .profile-panel-body'],
  'page-transition-ways': ['.lobby-showcase > .lobby-showcase-panel'],
};
const cardNames = ['window-card', 'window-card-2'];
const rowName = 'window-row';

export function opensWindow(kind: string | undefined) {
  return kind !== undefined && kind in cardsOf;
}

type Box = { left: number; top: number; right: number; bottom: number };
/** Top left, top right, bottom right, bottom left. */
type Corners = [string, string, string, string];
type Look = { box: Box; corners: Corners; face: string };

function look(element: Element): Look {
  const style = getComputedStyle(element);
  const { left, top, right, bottom } = element.getBoundingClientRect();
  // What has no colour of its own lies on a white panel: over it, it is a white card too.
  const plain = style.backgroundColor === 'rgba(0, 0, 0, 0)';
  const own: Corners = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ];
  return {
    box: { left, top, right, bottom },
    corners:
      plain && own.every((corner) => corner === '0px')
        ? ['1.25rem', '1.25rem', '1.25rem', '1.25rem']
        : own,
    face: plain ? '#fff' : style.backgroundColor,
  };
}

function lookAt(selector: string) {
  const element = document.querySelector(selector);
  // On a phone the workspace's cards lie one on another and only one is seen (PhoneViews).
  return element && getComputedStyle(element).visibility !== 'hidden'
    ? look(element)
    : undefined;
}

/** What is on screen now of a window: the row, or the cards it has opened into. */
export function windowLooks(kind: string, row: string) {
  return {
    row: lookAt(row),
    cards: (cardsOf[kind] ?? []).flatMap((card) => lookAt(card) ?? []),
  };
}

function around(boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map(({ left }) => left)),
    top: Math.min(...boxes.map(({ top }) => top)),
    right: Math.max(...boxes.map(({ right }) => right)),
    bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
  };
}

/** The part of the row each card comes from: the row divided as the cards divide their place. */
function partsOfRow(row: Look, cards: Look[]) {
  const whole = around(cards.map(({ box }) => box));
  const [first, second] = cards;
  const beside = !!second && second.box.left >= first!.box.right;
  // Where the row parts: under the middle of the space between the cards.
  const share = !second
    ? 1
    : beside
      ? ((first!.box.right + second.box.left) / 2 - whole.left) /
        (whole.right - whole.left)
      : ((first!.box.bottom + second.box.top) / 2 - whole.top) /
        (whole.bottom - whole.top);
  const { left, top, right, bottom } = row.box;
  const x = beside ? left + (right - left) * share : right;
  const y = second && !beside ? top + (bottom - top) * share : bottom;
  const [a, b, c, d] = row.corners;
  if (!second) return { whole, parts: [{ ...row, cut: undefined }] };
  return {
    whole,
    parts: beside
      ? [
          {
            ...row,
            box: { left, top, right: x, bottom },
            corners: [a, '0px', '0px', d] as Corners,
            cut: 'right' as Side,
          },
          {
            ...row,
            box: { left: x, top, right, bottom },
            corners: ['0px', b, c, '0px'] as Corners,
            cut: 'left' as Side,
          },
        ]
      : [
          {
            ...row,
            box: { left, top, right, bottom: y },
            corners: [a, b, '0px', '0px'] as Corners,
            cut: 'bottom' as Side,
          },
          {
            ...row,
            box: { left, top: y, right, bottom },
            corners: ['0px', '0px', c, d] as Corners,
            cut: 'top' as Side,
          },
        ],
  };
}

const sides = ['top', 'right', 'bottom', 'left'] as const;
type Side = (typeof sides)[number];

/** How far round a card its shadow may be seen. */
const shadowRoom = '-6rem';

/** What is seen of a card: cut off `room` before the edge on each side. */
const seen = (room: (side: Side) => string) =>
  `inset(${sides.map(room).join(' ')})`;

const pixels = (length: string) =>
  parseFloat(length) *
  (length.endsWith('rem')
    ? parseFloat(getComputedStyle(document.documentElement).fontSize)
    : 1);

/**
 * The same look with four equal corners. A card with uneven ones (a half of a parted row, a bar of a chart) has
 * its content and its shadow cut out anew for every picture, the dearest way there is: across a wide screen the
 * graphics card could not keep up, and a solution's opening lost 50 pictures instead of 14. So where a side has
 * square corners the card goes on past it, by as much as its corners are round (`past`), and is cut off where it
 * ended. Corners that cannot be hidden so stay as they are.
 */
function evened(part: Look): {
  look: Look;
  past: Partial<Record<Side, number>>;
} {
  const { box, corners } = part;
  const square = corners.map((corner) => parseFloat(corner) === 0);
  const round = new Set(corners.filter((_, at) => !square[at]));
  const [corner] = round;
  if (round.size !== 1 || !corner || !square.includes(true))
    return { look: part, past: {} };
  const [a, b, c, d] = square;
  const longer: Record<Side, boolean> = {
    top: !!(a && b),
    right: !!(b && c),
    bottom: !!(c && d),
    left: !!(d && a),
  };
  // Every square corner has to lie on such a side.
  const hidden = [
    longer.top || longer.left,
    longer.top || longer.right,
    longer.bottom || longer.right,
    longer.bottom || longer.left,
  ];
  if (square.some((is, at) => is && !hidden[at]))
    return { look: part, past: {} };
  const by = pixels(corner);
  const past = Object.fromEntries(
    sides.filter((side) => longer[side]).map((side) => [side, by]),
  ) as Partial<Record<Side, number>>;
  return {
    look: {
      ...part,
      box: {
        left: box.left - (past.left ?? 0),
        top: box.top - (past.top ?? 0),
        right: box.right + (past.right ?? 0),
        bottom: box.bottom + (past.bottom ?? 0),
      },
      corners: [corner, corner, corner, corner],
    },
    past,
  };
}

const openMs = 600;
/** Shorter: where one goes back to is known already. */
const closeMs = 480;
/** Sets off softly and brakes long, as the unfolding panels do. */
const moving = 'cubic-bezier(0.45, 0, 0.15, 1)';

/**
 * Where one of the window's pictures stands when its box is `box`. The browser has put it at its own place
 * (`own`) with a transform; that stays, and only the way from there is counted, as left and top. So the transform
 * need not be asked for: the first question about any of the pictures works the styles of them all out.
 */
const placed =
  (own: Box) =>
  (box: Box): Keyframe => ({
    left: `${box.left - own.left}px`,
    top: `${box.top - own.top}px`,
    width: `${box.right - box.left}px`,
    height: `${box.bottom - box.top}px`,
  });

/**
 * The pictures that lie on the page, whatever the page change: every named part but the header's
 * (app-…), which stays at the top of the window, and not the picture of the whole page (root),
 * which is as large as the window and shows the new page as it is, scrolled or not.
 */
const onPage = /^::view-transition-(group|old|new)\(((?!root\)|app-)[\w-]+)\)$/;
/** Once the page is scrolled, what is left of the motion takes no longer than this. */
const hurriedMs = 220;
/** The dark page going out into the light home page (and back) not so fast: it would flash. */
const hurriedLightMs = 420;
/** Less is a finger resting on the wheel, not scrolling. */
const scrolledPx = 4;

function picturesMoving() {
  return (document.getAnimations?.() ?? []).flatMap((animation) => {
    const { effect } = animation;
    const picture = effect instanceof KeyframeEffect && effect.pseudoElement;
    return picture && picture.startsWith('::view-transition')
      ? [{ animation, effect, picture }]
      : [];
  });
}

const sizes = ['transform', 'width', 'height'] as const;

/**
 * The browser moves every named part from where it was to where it is, also one that has not moved (the header, the
 * title, the whole page). As long as anything moves, it works out the styles of all these anew for every
 * picture: a third of what a row's opening costs on a slow computer. What goes nowhere stands instead (and then
 * goes with a page that is scrolled by itself).
 */
export function restInPlace() {
  for (const { animation, effect, picture } of picturesMoving()) {
    if (
      !(animation instanceof CSSAnimation) ||
      !picture.startsWith('::view-transition-group(')
    )
      continue;
    const frames = effect.getKeyframes();
    const [from, to] = [frames[0], frames.at(-1)];
    // Only the browser's own way from place to place, not a fade the styles give a part.
    if (from?.width && to && sizes.every((size) => from[size] === to[size]))
      animation.cancel();
  }
}

/**
 * The new page can be scrolled while the pictures of a page change still move (transition.ready,
 * any kind of change). They then go with it, all by the same way, as if they were on it already:
 * otherwise the panel would slide from under a card that stays, and the card would jump to its
 * place at the end. The motion also gets out of the way: the rest of it plays faster. Until the
 * page is scrolled nothing is touched. Gives back what stops all this.
 */
export function goWithPage() {
  const start = window.scrollY;
  const moved = new Set<string>();
  const leaving = new Set<string>();
  const coming = new Set<string>();
  /** The browser's own motions, with the aim they had when the pictures were taken. */
  const aims = new Map<KeyframeEffect, Keyframe[]>();
  for (const { animation, effect, picture } of picturesMoving()) {
    const [, part, name] = onPage.exec(picture) ?? [];
    if (!name) continue;
    if (part === 'old') leaving.add(name);
    else if (part === 'new') coming.add(name);
    else {
      moved.add(name);
      if (animation instanceof CSSAnimation)
        aims.set(effect, effect.getKeyframes());
    }
  }
  // What only the old page had fades where it was; what only the new one has is on it already.
  for (const name of leaving) if (!coming.has(name)) moved.add(name);
  let shifts: Animation[] = [];
  let hurried = false;
  const hurry = () => {
    if (hurried) return;
    hurried = true;
    const to = document.documentElement.classList.contains(
      'page-transition-dissolve',
    )
      ? hurriedLightMs
      : hurriedMs;
    for (const { animation } of picturesMoving()) {
      const { endTime } = animation.effect!.getComputedTiming();
      const left = Number(endTime) - Number(animation.currentTime ?? 0);
      if (left > to) animation.updatePlaybackRate(left / to);
    }
  };
  // While the pictures are there, the wheel cannot reach what scrolls by itself on the new page (the
  // code, the task's text), and a page as tall as the window does not move: the motion makes way
  // for it just as well.
  let frame = 0;
  const turned = () => {
    frame ||= window.requestAnimationFrame(() => {
      if (!shifts.length && window.scrollY === start) hurry();
    });
  };
  const follow = () => {
    const way = start - window.scrollY;
    if (!shifts.length) {
      if (Math.abs(way) < scrolledPx) return;
      // The browser aims its own motions at where the page is at the moment, so a part of the
      // way would be counted twice: they keep the aim they had before the page moved.
      for (const [effect, frames] of aims) effect.setKeyframes(frames);
      hurry();
      shifts = [...moved].map((name) =>
        document.documentElement.animate(
          { translate: ['0 0', '0 0'] },
          {
            duration: 1,
            fill: 'both',
            pseudoElement: `::view-transition-group(${name})`,
          },
        ),
      );
    }
    for (const { effect } of shifts)
      (effect as KeyframeEffect).setKeyframes({
        translate: [`0 ${way}px`, `0 ${way}px`],
      });
  };
  window.addEventListener('scroll', follow, { passive: true });
  window.addEventListener('wheel', turned, { passive: true });
  return () => {
    window.cancelAnimationFrame(frame);
    window.removeEventListener('scroll', follow);
    window.removeEventListener('wheel', turned);
    shifts.forEach((shift) => shift.cancel());
  };
}

/**
 * Moves the window's pictures, just taken (transition.ready): from the row to its cards
 * (`opens`), or back into the row. Here it only reads where they stand, and gives back what sets them in motion:
 * so everything is read before anything is changed. That in turn gives back what takes the motions off again:
 * kept, they would move the pictures of the next window too.
 */
export function windowMotion(row: Look, cards: Look[], opens: boolean) {
  const motions: Animation[] = [];
  const end = () => motions.forEach((motion) => motion.cancel());
  if (!cards.length) return () => end;
  const duration = opens ? openMs : closeMs;
  const play = (name: string, frames: Keyframe[], easing: string) =>
    motions.push(
      document.documentElement.animate(frames, {
        duration,
        easing,
        fill: 'both',
        pseudoElement: `::view-transition-group(${name})`,
      }),
    );
  const travel = (name: string, asRow: Keyframe, asCard: Keyframe) =>
    play(name, opens ? [asRow, asCard] : [asCard, asRow], moving);

  const { whole, parts } = partsOfRow(row, cards);
  const rowAt = placed(row.box);
  return () => {
    // The words of the row go along on top of its parts while they fade.
    travel(rowName, rowAt(row.box), rowAt(whole));
    cards.forEach((card, index) => {
      const name = cardNames[index]!;
      const part = parts[index]!;
      const at = placed(card.box);
      const dressed = (
        { box, corners, face }: Look,
        room: (side: Side) => string,
      ): Keyframe => ({
        ...at(box),
        borderRadius: corners.join(' '),
        backgroundColor: face,
        clipPath: seen(room),
      });
      const { look: even, past } = evened(part);
      // The shadow of one card does not fall on the other: it ends where the two meet.
      const free = (side: Side) => (side === part.cut ? '0px' : shadowRoom);
      travel(
        name,
        dressed(even, (side) => (past[side] ? `${past[side]}px` : free(side))),
        dressed(card, free),
      );
      // Lifted over the page as it sets off, laid down as it arrives.
      play(
        name,
        [
          { boxShadow: `0 1rem 3rem rgb(9 9 11 / 0%)` },
          {
            boxShadow: `0 1rem 3rem rgb(9 9 11 / 24%)`,
            offset: 0.35,
          },
          { boxShadow: `0 1rem 3rem rgb(9 9 11 / 24%)`, offset: 0.6 },
          { boxShadow: `0 1rem 3rem rgb(9 9 11 / 0%)` },
        ],
        'ease-in-out',
      );
    });
    return end;
  };
}
