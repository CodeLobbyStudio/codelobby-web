import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** The site with nothing noted yet: what the wheel did is kept by the modules themselves. */
async function load() {
  vi.resetModules();
  const [{ followWheel, scrollBegan }, { scrollToSection, glideGoesOn }] =
    await Promise.all([
      import('../src/app/wheel'),
      import('../src/app/scrollToSection'),
    ]);
  stops.push(followWheel());
  return { scrollBegan, scrollToSection, glideGoesOn };
}

const stops: (() => void)[] = [];
let now = 0;
let nextFrame: FrameRequestCallback | undefined;

function turn(at: number, deltaY: number) {
  now = at;
  const event = new WheelEvent('wheel', { deltaY, cancelable: true });
  Object.defineProperty(event, 'timeStamp', { value: at });
  window.dispatchEvent(event);
  return event;
}

function setScroll(top: number) {
  Object.defineProperty(window, 'scrollY', { value: top, configurable: true });
}

beforeEach(() => {
  now = 0;
  nextFrame = undefined;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    nextFrame = callback;
    return 1;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    nextFrame = undefined;
  });
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(
    3000,
  );
});
afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  setScroll(0);
  document.body.innerHTML = '';
});

function section() {
  const element = document.createElement('section');
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 1000, 300, 200),
  );
  return element;
}

it('tells a scroll of its own from a wheel that only runs down', async () => {
  const { scrollBegan } = await load();
  turn(1000, 40);
  turn(1016, 30);
  // Two turns the busy page got as one: bigger, but not quicker.
  turn(1066, 52);
  turn(1082, 12);
  expect(scrollBegan()).toBe(1000);

  // A new push of the fingers, the other way, and after a pause.
  turn(1098, 60);
  expect(scrollBegan()).toBe(1098);
  turn(1114, -20);
  expect(scrollBegan()).toBe(1114);
  turn(1400, -20);
  expect(scrollBegan()).toBe(1400);

  // A wheel spinning free: its last notches come further and further apart.
  turn(1450, -20);
  turn(1540, -20);
  turn(1700, -20);
  expect(scrollBegan()).toBe(1400);
});

it('glides to a section though the wheel still runs down from before the click', async () => {
  const { scrollToSection, glideGoesOn } = await load();
  turn(1000, 40);
  now = 1010;
  scrollToSection(section(), false);
  expect(turn(1016, 30).defaultPrevented).toBe(true);
  expect(nextFrame).toBeDefined();
  expect(glideGoesOn()).toBe(true);

  // The person scrolls on their own: the page is theirs at once.
  expect(turn(1032, 120).defaultPrevented).toBe(false);
  expect(nextFrame).toBeUndefined();
  expect(glideGoesOn()).toBe(false);
});

it('stops a glide when the page is changed, or another one sets off', async () => {
  const { scrollToSection } = await load();
  const { stopGlide } = await import('../src/app/scrollToSection');
  const ended = vi.mocked(window.cancelAnimationFrame);
  scrollToSection(section(), false);
  scrollToSection(section(), false);
  expect(ended).toHaveBeenCalledTimes(1);
  expect(nextFrame).toBeDefined();
  stopGlide();
  expect(nextFrame).toBeUndefined();
});

/** A panel whose entrance is running, as the browser gives it to the page. */
function unfolding(name: string) {
  let end = () => {};
  class CSSAnimation {
    animationName = name;
    finished = new Promise<void>((resolve) => (end = resolve));
  }
  vi.stubGlobal('CSSAnimation', CSSAnimation);
  const panel = document.createElement('div');
  document.body.append(panel);
  panel.getAnimations = () => [new CSSAnimation() as unknown as Animation];
  const event = new Event('animationstart', { bubbles: true });
  Object.defineProperty(event, 'animationName', { value: name });
  return { panel, begin: () => panel.dispatchEvent(event), end: () => end() };
}

it('unfolds a panel further when the page is scrolled meanwhile', async () => {
  const { unfoldFollowsScroll } =
    await import('../src/app/unfoldFollowsScroll');
  stops.push(unfoldFollowsScroll());
  const { panel, begin, end } = unfolding('profile-unfold');
  const reach = () => panel.style.getPropertyValue('--unfold-scrolled');

  begin();
  // Not scrolled: nothing is touched.
  expect(reach()).toBe('');
  setScroll(240);
  window.dispatchEvent(new Event('scroll'));
  expect(reach()).toBe('240px');

  end();
  await Promise.resolve();
  await Promise.resolve();
  expect(reach()).toBe('');
  window.dispatchEvent(new Event('scroll'));
  expect(reach()).toBe('');
});

it('leaves other entrances alone', async () => {
  const { unfoldFollowsScroll } =
    await import('../src/app/unfoldFollowsScroll');
  stops.push(unfoldFollowsScroll());
  setScroll(240);
  const { panel, begin } = unfolding('profile-rise');
  begin();
  expect(panel.style.getPropertyValue('--unfold-scrolled')).toBe('');
});
