import { canAnimate } from './flowMotion';
import { codeLength } from './inviteCode';

/**
 * A character typed into the white place waiting for it. The character itself is there from the
 * first frame, as an answer to the key, and only settles; the color of the place spreads under it
 * from the middle, and the tile gives a small hop. All of it is over about when an average typist
 * hits the next key, and nothing waits for it. A keyframe left out is how the tile stands by
 * itself, so one lifted under the pointer lands there and not beside.
 */
const letterIn: Keyframe[] = [
  { scale: 0.72, easing: 'cubic-bezier(0.25, 0.7, 0.4, 1)' },
  { scale: 1.06, offset: 0.55, easing: 'ease-in-out' },
  { scale: 1 },
];
const letterMs = 240;
const bloom = {
  clipPath: ['circle(16% at 50% 50%)', 'circle(75% at 50% 50%)'],
};
const bloomTiming = {
  duration: 260,
  easing: 'cubic-bezier(0.3, 0.6, 0.35, 1)',
};
const hop: Keyframe[] = [
  { translate: '0 0', scale: 1, easing: 'cubic-bezier(0.25, 0.7, 0.4, 1)' },
  { scale: 1.07, offset: 0.4, easing: 'ease-in-out' },
  {},
];
const hopMs = 300;
/** The white place, for as long as the color has not covered it (lobby-showcase.css). */
const place: Keyframe[] = [
  { backgroundColor: '#fff', boxShadow: '0 1px 3px rgb(9 9 11 / 14%)' },
  { backgroundColor: '#fff' },
];

/** Of a few pasted at once, each tile grows out of its dot, a little past its size, and settles. */
const pop: Keyframe[] = [
  { opacity: 0, scale: 0.45, easing: 'cubic-bezier(0.25, 0.7, 0.4, 1)' },
  { opacity: 1, offset: 0.4 },
  { scale: 1.08, offset: 0.5, easing: 'ease-in-out' },
  { opacity: 1 },
];
const popMs = 380;
/** Between one pasted character and the next. */
const stepMs = 36;

/** The whole code nods once, from its first tile to the last. */
const nod: Keyframe[] = [
  { translate: '0 0', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  { translate: '0 -0.3125rem', offset: 0.4, easing: 'ease-in-out' },
  { translate: '0 0' },
];
const nodMs = 380;
/** The last character lands first. */
const nodDelayMs = 160;

const faceOf = (tile?: Element) => tile?.querySelector('.join-code-face');

/**
 * Plays the change of the code just shown in the tiles (its selection too). The colors belong to
 * the places: one spreads in a place just filled and melts away in one just emptied, and stays
 * where a character is only replaced. The characters that came settle in, the ones only pushed
 * aside stay calm, and the one that completes the code sends a nod through all of them.
 */
export function playCodeChange(row: Element, before: string, after: string) {
  if (before === after || !canAnimate(row)) return;
  const tiles = [...row.querySelectorAll('.lobby-code-tile')];
  let start = 0;
  while (start < after.length && before[start] === after[start]) start++;
  let end = after.length;
  for (
    let was = before.length;
    end > start && was > start && before[was - 1] === after[end - 1];
    was--
  )
    end--;

  if (end - start === 1) {
    const face = faceOf(tiles[start]);
    face?.firstElementChild?.animate(letterIn, letterMs);
    face?.animate(hop, hopMs);
    if (after.length > before.length) {
      const filled = faceOf(tiles[after.length - 1]);
      filled?.animate(bloom, { ...bloomTiming, pseudoElement: '::before' });
      filled?.animate(place, bloomTiming.duration);
    }
  } else
    for (let index = start; index < end; index++)
      faceOf(tiles[index])?.animate(pop, {
        duration: popMs,
        delay: (index - start) * stepMs,
        fill: 'backwards',
      });

  for (const tile of tiles.slice(after.length, before.length)) {
    const color = getComputedStyle(tile).getPropertyValue('--tile');
    if (tile.hasAttribute('data-selected')) {
      // The place typed into next: white at once, under the color still leaving it.
      for (const animation of tile.getAnimations({ subtree: true }))
        if ((animation as CSSAnimation).animationName === 'join-place-in')
          animation.finish();
      tile.animate(
        { backgroundColor: [color, '#fff'] },
        { duration: 200, easing: 'ease-out', pseudoElement: '::after' },
      );
    } else
      tile.animate(
        { backgroundColor: [color, 'transparent'] },
        { duration: 200, easing: 'ease-out' },
      );
  }

  if (
    after.length === codeLength &&
    before.length < codeLength &&
    end - start === 1
  )
    tiles.forEach((tile, index) =>
      tile.animate(nod, {
        duration: nodMs,
        delay: nodDelayMs + index * 32,
      }),
    );
}
