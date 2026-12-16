import { afterEach, beforeEach, expect, it, vi } from 'vitest';

type Move = {
  element: Element;
  keyframes: Keyframe[];
  pseudo?: string | null;
  cancelled: boolean;
  finish: () => void;
};
let moves: Move[] = [];

/** The motion as in a browser that moves pseudo-elements (jsdom does not say it can). */
async function load() {
  vi.resetModules();
  class KeyframeEffect {
    get pseudoElement() {
      return null;
    }
  }
  vi.stubGlobal('KeyframeEffect', KeyframeEffect);
  return import('../src/features/lobby/flowMotion');
}

beforeEach(() => {
  moves = [];
  Element.prototype.animate = function (this: Element, keyframes, options) {
    const listeners: (() => void)[] = [];
    const move: Move = {
      element: this,
      keyframes: keyframes as Keyframe[],
      pseudo: (options as KeyframeAnimationOptions).pseudoElement,
      cancelled: false,
      finish: () => listeners.forEach((listener) => listener()),
    };
    moves.push(move);
    return {
      addEventListener: (type: string, listener: () => void) => {
        if (type === 'finish') listeners.push(listener);
      },
      cancel: () => (move.cancelled = true),
    } as unknown as Animation;
  };
  document.body.innerHTML =
    '<main style="background-color: rgb(255, 255, 255)"><section style="border-bottom: 1px solid rgb(228, 228, 231)"></section></main>';
});
afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'animate');
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

it('moves the bottom of a frame without painting it anew: only a cover slides', async () => {
  const { moveEdge, readEdge } = await load();
  const card = document.querySelector('section')!;

  moveEdge(readEdge(card, 120, 0), { duration: 400 });

  expect(moves).toHaveLength(1);
  expect(moves[0]).toMatchObject({
    element: card,
    pseudo: '::after',
    keyframes: [
      { transform: 'translateY(-120px)' },
      { transform: 'translateY(0px)' },
    ],
  });
  expect(card).toHaveClass('flow-frame', 'flow-cover');
  expect(card.style.getPropertyValue('--flow-around')).toBe(
    'rgb(255, 255, 255)',
  );

  // Over: nothing of it stays on the frame.
  moves[0].finish();
  expect(card).not.toHaveClass('flow-frame');
  expect(card).not.toHaveClass('flow-cover');
  expect(card.style.getPropertyValue('--flow-around')).toBe('');
});

it('cuts the frame off where it lies on more than one plain colour', async () => {
  const { moveEdge, readEdge } = await load();
  document.querySelector('main')!.style.backgroundImage =
    'linear-gradient(red, blue)';
  const card = document.querySelector('section')!;

  moveEdge(readEdge(card, 120, 0), { duration: 400 });

  expect(card).not.toHaveClass('flow-cover');
  expect(moves[0].keyframes[0].clipPath).toMatch(/^inset\(0 0 120px 0/);
});

it('draws on a panel that has got shorter, but not one with a border', async () => {
  const { moveEdge, readEdge } = await load();
  const card = document.querySelector('section')!;

  expect(moveEdge(readEdge(card, -80, 0), { duration: 400 })).toEqual([]);
  expect(moves).toHaveLength(0);

  card.style.border = '0';
  moveEdge(readEdge(card, -80, 0), { duration: 400 });
  expect(card).toHaveClass('flow-longer');
  expect(moves[0].keyframes[0]).toEqual({ transform: 'translateY(80px)' });
});

it('takes the last move over when the frame is moved again', async () => {
  const { moveEdge, readEdge } = await load();
  const card = document.querySelector('section')!;

  moveEdge(readEdge(card, 120, 0), { duration: 400 });
  moveEdge(readEdge(card, 40, 120), { duration: 320 });

  expect(moves.map(({ cancelled }) => cancelled)).toEqual([true, false]);
  // The first one's end, coming late, does not take the second one away.
  moves[0].finish();
  expect(card).toHaveClass('flow-cover');
});

it('does not make the page longer while what is under a shorter step comes up', async () => {
  const { playResize } = await load();
  document.body.innerHTML =
    '<div class="site-shell"><main><div id="step"></div><footer></footer></main></div>';
  const shell = document.querySelector<HTMLElement>('.site-shell')!;

  playResize(document.querySelector<HTMLElement>('#step')!, 300, {
    duration: 400,
  });
  const footer = moves.find(({ element }) => element.matches('footer'))!;
  expect(footer.keyframes[0]).toEqual({ transform: 'translateY(300px)' });
  expect(shell.style.overflowY).toBe('clip');

  footer.finish();
  expect(shell.style.overflowY).toBe('');
});
