import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { followGround, type HeaderOver } from '../src/app/layouts/headerGround';
import {
  glideAhead,
  glideEase,
  scrollToSection,
  scrollToTop,
  stopGlide,
} from '../src/app/scrollToSection';

/** The page as it is scrolled, and the frames of a glide drawn by hand. */
let top = 0;
let frames: FrameRequestCallback[] = [];
let clock = 0;
const places: number[] = [];

/** So many milliseconds of the glide, frame by frame. */
function pass(ms: number) {
  for (let gone = 0; gone < ms; gone += 10) {
    clock += 10;
    const now = frames;
    frames = [];
    act(() => {
      for (const frame of now) frame(clock);
    });
  }
}

beforeEach(() => {
  top = 0;
  clock = 1000;
  frames = [];
  places.length = 0;
  Object.defineProperty(window, 'scrollY', {
    configurable: true,
    get: () => top,
  });
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
    frames.push(frame),
  );
  vi.spyOn(window, 'scrollTo').mockImplementation((to) => {
    top = (to as ScrollToOptions).top!;
    places.push(top);
    window.dispatchEvent(new Event('scroll'));
  });
});
afterEach(() => {
  stopGlide();
  vi.restoreAllMocks();
  delete (window as { scrollY?: number }).scrollY;
});

it('sets off softly and comes to rest quietly', () => {
  const way = Array.from({ length: 101 }, (_, i) => glideEase(i / 100));
  expect(way[0]).toBe(0);
  expect(way[100]).toBe(1);
  const steps = way.slice(1).map((place, i) => place - way[i]!);
  expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
  // Never so quick in the middle as when it was eased in and out alike (three times the mean).
  expect(Math.max(...steps)).toBeLessThan(0.022);
  expect(steps[0]).toBeLessThan(0.005);
  expect(steps[99]).toBeLessThan(0.001);
});

it('knows where the page will be while it glides, and only then', () => {
  expect(glideAhead(100)).toBeUndefined();
  top = 2000;
  scrollToTop();
  expect(glideAhead(Infinity)).toBe(0);
  pass(200);
  expect(glideAhead(0)).toBeCloseTo(top);
  expect(glideAhead(100)).toBeLessThan(top);
  pass(1000);
  expect(top).toBe(0);
  expect(glideAhead(100)).toBeUndefined();
});

it('glides back up when the logo is picked on the home page, with no link lit on the way', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  );
  const nav = within(
    screen.getByRole('navigation', { name: 'Nawigacja główna' }),
  );
  await user.click(nav.getByRole('link', { name: 'Ranking' }));
  pass(1500);
  act(() => window.scrollTo({ top: 2000 }));
  places.length = 0;
  await user.click(
    within(screen.getByRole('banner')).getByRole('link', { name: /CodeLobby/ }),
  );
  // Not there at once.
  expect(top).toBeGreaterThan(1000);
  pass(300);
  expect(top).toBeGreaterThan(0);
  expect(top).toBeLessThan(2000);
  for (const link of nav.getAllByRole('link'))
    expect(link).not.toHaveAttribute('aria-current');
  pass(1200);
  expect(top).toBe(0);
  expect(places.length).toBeGreaterThan(40);
  expect([...places].sort((a, b) => b - a)).toEqual(places);
});

function headerOver(dusk: { top: number; height: number }) {
  document.body.innerHTML =
    '<header><i class="header-ground"></i></header><div class="home-dusk"></div>';
  document.querySelector('.home-dusk')!.getBoundingClientRect = () =>
    new DOMRect(0, dusk.top - top, 1000, dusk.height);
  return document.querySelector('header')!;
}

it('turns before the page glides out of the dark, and is done when it stops', () => {
  const header = headerOver({ top: 700, height: 500 });
  top = 2000;
  const said: HeaderOver[] = [];
  const leave = followGround(header, (over) => said.push(over));
  expect(said.at(-1)).toBe('dark');
  scrollToTop();
  pass(20);
  // What is quiet in it can be read over the greys to come.
  expect(header).toHaveAttribute('data-between');
  while (said.at(-1) === 'dark' && clock < 4000) pass(10);
  // The middle of the dusk is not under it yet.
  expect(top).toBeGreaterThan(950);
  pass(1500);
  expect(said.at(-1)).toBe('mist');
  expect(new Set(said)).toEqual(new Set(['dark', 'light', 'mist']));
  leave();
});

it('has the look of the section gone to from another page at once', () => {
  const header = headerOver({ top: 700, height: 500 });
  const said: HeaderOver[] = [];
  const section = document.createElement('section');
  section.getBoundingClientRect = () => new DOMRect(0, 2000 - top, 1000, 700);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(
    5000,
  );
  // The page is put in the light part, and glides to the dark one from there.
  top = 128;
  const leave = followGround(header, (over) => said.push(over), 2000);
  scrollToSection(section, false);
  pass(1500);
  expect(top).toBe(2000);
  expect(new Set(said)).toEqual(new Set(['dark']));
  // There, it follows the page again.
  window.scrollTo({ top: 128 });
  expect(said.at(-1)).toBe('light');
  leave();
  // Without a section to go to it lies on what is under it.
  const here: HeaderOver[] = [];
  followGround(header, (over) => here.push(over))();
  expect(here.at(-1)).toBe('light');
});
