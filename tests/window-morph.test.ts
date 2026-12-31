import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { restInPlace, windowMotion } from '../src/app/windowMorph';

type Played = { frames: Keyframe[]; picture: string };
let played: Played[];

beforeEach(() => {
  played = [];
  document.documentElement.animate = ((frames: Keyframe[], options) => {
    played.push({
      frames,
      picture: (options as KeyframeAnimationOptions).pseudoElement ?? '',
    });
    return { cancel: vi.fn() } as unknown as Animation;
  }) as typeof document.documentElement.animate;
});

afterEach(() => {
  Reflect.deleteProperty(document.documentElement, 'animate');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});
const all = (corner: string) =>
  [corner, corner, corner, corner] as [string, string, string, string];
const row = {
  box: box(100, 200, 500, 300),
  corners: all('16px'),
  face: '#eee',
};
const beside = [
  { box: box(0, 0, 490, 800), corners: all('20px'), face: '#fff' },
  { box: box(510, 0, 1000, 800), corners: all('20px'), face: '#fff' },
];
const way = (picture: string) =>
  played.find(
    ({ frames, picture: name }) =>
      name === `::view-transition-group(${picture})` && frames[0]!.width,
  )!.frames;

it('parts a row into two cards with equal corners, the square ones hidden where the two meet', () => {
  windowMotion(row, beside, true)();
  const [left] = way('window-card');
  const [right] = way('window-card-2');
  // Each goes on 16 px past the middle and is cut off there, so it looks square; elsewhere its shadow has room.
  expect(left).toMatchObject({
    width: '216px',
    borderRadius: '16px 16px 16px 16px',
    clipPath: 'inset(-6rem 16px -6rem -6rem)',
  });
  expect(right).toMatchObject({
    width: '216px',
    left: '-226px',
    borderRadius: '16px 16px 16px 16px',
    clipPath: 'inset(-6rem -6rem -6rem 16px)',
  });
  // They end as the cards are, in their own place.
  expect(way('window-card-2')[1]).toMatchObject({
    width: '490px',
    left: '0px',
    top: '0px',
    clipPath: 'inset(-6rem -6rem -6rem 0px)',
  });
});

it('goes back the same way, and leaves corners it cannot hide as they are', () => {
  windowMotion(row, [beside[0]!], false)();
  expect(way('window-card')[1]).toMatchObject({
    width: '400px',
    borderRadius: '16px 16px 16px 16px',
    clipPath: 'inset(-6rem -6rem -6rem -6rem)',
  });
  played = [];
  const odd = { ...row, corners: ['16px', '0px', '16px', '0px'] as never };
  windowMotion(odd, [beside[0]!], true)();
  expect(way('window-card')[0]).toMatchObject({
    width: '400px',
    borderRadius: '16px 0px 16px 0px',
  });
});

it('stops only the pictures that go from a place to the same place', () => {
  class Motion {
    cancel = vi.fn();
    effect: unknown;
    constructor(name: string, from: Keyframe, to: Keyframe) {
      const effect = new Effect();
      effect.pseudoElement = `::view-transition-group(${name})`;
      effect.getKeyframes = () => [from, to];
      this.effect = effect;
    }
  }
  class Effect {
    pseudoElement = '';
    getKeyframes = (): Keyframe[] => [];
  }
  vi.stubGlobal('CSSAnimation', Motion);
  vi.stubGlobal('KeyframeEffect', Effect);
  const place = { transform: 'none', width: '10px', height: '5px' };
  const still = new Motion('root', place, { ...place });
  const goes = new Motion('app-brand', place, { ...place, width: '12px' });
  const fades = new Motion('window-row', { opacity: '0' }, { opacity: '1' });
  document.getAnimations = () => [still, goes, fades] as never;
  restInPlace();
  Reflect.deleteProperty(document, 'getAnimations');
  expect(still.cancel).toHaveBeenCalledOnce();
  expect(goes.cancel).not.toHaveBeenCalled();
  expect(fades.cancel).not.toHaveBeenCalled();
});
