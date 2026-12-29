import { afterEach, expect, it, vi } from 'vitest';
import { paintedAhead } from '../src/app/paintedAhead';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('draws each group of samples once in a visit and leaves nothing behind', () => {
  vi.useFakeTimers();
  vi.stubGlobal('requestIdleCallback', (work: IdleRequestCallback) =>
    window.setTimeout(() =>
      work({ didTimeout: false, timeRemaining: () => 50 }),
    ),
  );
  vi.stubGlobal('cancelIdleCallback', (id: number) => window.clearTimeout(id));
  const seen = new Set<string>();
  const first = () => [...seen].at(-1);
  const look = (ms: number) => {
    for (let passed = 0; passed < ms; passed += 20) {
      vi.advanceTimersByTime(20);
      const box = document.body.querySelector<HTMLElement>('[aria-hidden]');
      if (!box) continue;
      expect(document.body.querySelectorAll('[aria-hidden]')).toHaveLength(1);
      expect(box.style.pointerEvents).toBe('none');
      seen.add(box.innerHTML);
    }
  };
  // The home page begins with what is met by scrolling down it, any other with what its first click needs.
  const stop = paintedAhead(100, true);
  look(140);
  expect(first()).toContain('gradient');
  look(260);
  // The page is left: the group on it goes at once, the next page goes on with the others.
  stop?.();
  expect(document.body.querySelector('[aria-hidden]')).toBeNull();
  const before = seen.size;
  expect(before).toBeGreaterThan(0);
  paintedAhead(100, false);
  look(140);
  expect(first()).not.toContain('gradient');
  look(6000);
  expect(seen.size).toBeGreaterThan(before);
  expect(document.body.innerHTML).toBe('');
  // All are drawn: no more work for the rest of the visit.
  expect(paintedAhead(100, true)).toBeUndefined();
});
