import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { playCodeChange } from '../src/features/lobby/codeMotion';

type Played = { on: string; what: string[]; pseudo?: string };
let played: Played[];

/** The tiles as they stand after the change: `place` is the empty one typed into next. */
function row(code: string, place = code.length) {
  const element = document.createElement('span');
  for (let index = 0; index < 8; index++) {
    const tile = document.createElement('span');
    tile.className = 'lobby-code-tile';
    tile.id = `tile${index}`;
    if (index === place) tile.dataset.selected = '';
    if (code[index])
      tile.innerHTML = `<span class="join-code-face" id="face${index}"><span id="letter${index}">${code[index]}</span></span>`;
    element.append(tile);
  }
  return element;
}

beforeEach(() => {
  played = [];
  Element.prototype.animate = vi.fn(function (
    this: Element,
    frames: Keyframe[] | PropertyIndexedKeyframes,
    timing: KeyframeAnimationOptions,
  ) {
    const names = Array.isArray(frames)
      ? frames.flatMap((frame) => Object.keys(frame))
      : Object.keys(frames);
    played.push({
      on: this.id,
      what: [...new Set(names)].filter(
        (name) => name !== 'easing' && name !== 'offset',
      ),
      pseudo: timing.pseudoElement ?? undefined,
    });
    return {} as Animation;
  }) as never;
  Element.prototype.getAnimations = vi.fn(() => []);
});

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'animate');
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
});

const colorsOf = () =>
  played.filter(({ what }) => what.includes('clipPath')).map(({ on }) => on);

it('shows a typed character at once, its color spreading in its place', () => {
  playCodeChange(row('K7Q'), 'K7', 'K7Q');
  const letter = played.find(({ on }) => on === 'letter2');
  // The answer to the key is the character: it never fades in.
  expect(letter?.what).toEqual(['scale']);
  expect(colorsOf()).toEqual(['face2']);
  // The others stay calm.
  expect(new Set(played.map(({ on }) => on))).toEqual(
    new Set(['letter2', 'face2']),
  );
});

it('keeps the color of a place whose character is only replaced', () => {
  playCodeChange(row('K9Q', 3), 'K7Q', 'K9Q');
  expect(colorsOf()).toEqual([]);
  expect(played.map(({ on }) => on)).toContain('letter1');
});

it('colors the place at the end when a character is put in the middle', () => {
  playCodeChange(row('K97Q'), 'K7Q', 'K97Q');
  expect(played.map(({ on }) => on)).toContain('letter1');
  expect(colorsOf()).toEqual(['face3']);
});

it('melts the color of an emptied place, white under it where one types next', () => {
  playCodeChange(row('K'), 'K7Q', 'K');
  expect(played).toEqual([
    { on: 'tile1', what: ['backgroundColor'], pseudo: '::after' },
    { on: 'tile2', what: ['backgroundColor'], pseudo: undefined },
  ]);
});

it('sends a nod through the whole code with its last character only', () => {
  const nods = () =>
    played.filter(
      ({ on, what }) => on.startsWith('tile') && what[0] === 'translate',
    );
  playCodeChange(row('K7Q2M4P'), 'K7Q2M4', 'K7Q2M4P');
  expect(nods()).toHaveLength(0);
  playCodeChange(row('K7Q2M4PZ'), 'K7Q2M4P', 'K7Q2M4PZ');
  expect(nods()).toHaveLength(8);
});
