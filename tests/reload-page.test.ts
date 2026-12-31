import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { reloadOnce } from '../src/app/reloadPage';

const reload = vi.fn();
beforeEach(() => {
  sessionStorage.clear();
  reload.mockClear();
  vi.stubGlobal('location', { reload });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('loads the page anew once, and not again while that has not helped', () => {
  vi.useFakeTimers();
  expect(reloadOnce()).toBe(true);
  expect(reloadOnce()).toBe(false);
  expect(reload).toHaveBeenCalledTimes(1);
  // Another new version, some time later.
  vi.advanceTimersByTime(60_000);
  expect(reloadOnce()).toBe(true);
});

it('stays where it is without a connection', () => {
  vi.stubGlobal('navigator', { onLine: false });
  expect(reloadOnce()).toBe(false);
  expect(reload).not.toHaveBeenCalled();
});
