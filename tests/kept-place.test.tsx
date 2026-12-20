import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import {
  MemoryRouter,
  useNavigate,
  type NavigateFunction,
} from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { keptPlace, notePlace, wasKept } from '../src/app/keptPlace';
import { RouteEffects } from '../src/app/RouteEffects';

afterEach(() => vi.restoreAllMocks());

let go: NavigateFunction;
function Page({ onReady }: { onReady: (navigate: NavigateFunction) => void }) {
  const navigate = useNavigate();
  useEffect(() => onReady(navigate), [navigate, onReady]);
  return <main id="main" tabIndex={-1} />;
}

const ready = (navigate: NavigateFunction) => {
  go = navigate;
};

/** The page's scroll as the browser would have it: moved, and heard of after. */
function page() {
  let top = 0;
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => top);
  vi.spyOn(window, 'scrollTo').mockImplementation((options) => {
    top = (options as ScrollToOptions).top ?? 0;
  });
  render(
    <MemoryRouter initialEntries={['/kontakt']}>
      <Page onReady={ready} />
      <RouteEffects />
    </MemoryRouter>,
  );
  return {
    at: () => top,
    scroll(to: number) {
      top = to;
      window.dispatchEvent(new Event('scroll'));
    },
  };
}

it("brings the browser's back to the home page to where it was left", () => {
  const { at, scroll } = page();
  // Come to by the header's link to a section, then read on to the end.
  act(() => void go('/', { state: { section: 'edytor' } }));
  scroll(3700);
  act(() => void go('/regulamin'));
  expect(at()).toBe(0);
  scroll(900);
  act(() => void go(-1));
  expect(at()).toBe(3700);
  act(() => void go(1));
  expect(at()).toBe(900);
});

it('brings a document back to where it was left, though it was picked in the switch', () => {
  const { at, scroll } = page();
  act(() => void go('/regulamin'));
  scroll(2400);
  // Picked in the switch: the page stays where it was scrolled.
  act(() => void go('/polityka-prywatnosci', { state: { fromSwitch: true } }));
  expect(at()).toBe(2400);
  scroll(600);
  act(() => void go('/regulamin', { state: { fromSwitch: true } }));
  scroll(3000);
  act(() => void go(-1));
  expect(at()).toBe(600);
  act(() => void go(1));
  expect(at()).toBe(3000);
});

it('knows a page kept at its very top from one never left', () => {
  notePlace('top', 0);
  expect(wasKept({ pathname: '/regulamin', key: 'top' }, true)).toBe(true);
  expect(wasKept({ pathname: '/kontakt', key: 'top' }, true)).toBe(true);
  expect(wasKept({ pathname: '/regulamin', key: 'top' }, false)).toBe(false);
  expect(wasKept({ pathname: '/regulamin', key: 'new' }, true)).toBe(false);
});

it('opens every other way in at the top, and pages that wait for data too', () => {
  const { at, scroll } = page();
  act(() => void go('/'));
  scroll(3700);
  act(() => void go('/lobbies'));
  scroll(500);
  // A link to the home page, not the way back to it.
  act(() => void go('/'));
  expect(at()).toBe(0);
  act(() => void go(-1));
  expect(at()).toBe(0);
});

it('keeps places only of the pages whole from their first picture', () => {
  notePlace('one', 700);
  expect(keptPlace({ pathname: '/', key: 'one' }, true)).toBe(700);
  expect(keptPlace({ pathname: '/', key: 'one' }, false)).toBe(0);
  expect(keptPlace({ pathname: '/regulamin', key: 'one' }, true)).toBe(700);
  expect(keptPlace({ pathname: '/profile/tasks', key: 'one' }, true)).toBe(0);
  expect(keptPlace({ pathname: '/', key: 'other' }, true)).toBe(0);
});

it('brings a document back to its place also when nothing was scrolled on it', () => {
  const { at, scroll } = page();
  act(() => void go('/regulamin'));
  scroll(150);
  act(() => void go('/polityka-prywatnosci', { state: { fromSwitch: true } }));
  act(() => void go('/regulamin', { state: { fromSwitch: true } }));
  act(() => void go(-1));
  expect(at()).toBe(150);
  act(() => void go(1));
  expect(at()).toBe(150);
});
