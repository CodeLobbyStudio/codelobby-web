import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({
    now: Date.parse('2026-12-26T10:00:00Z'),
    toFake: ['Date', 'performance', 'setInterval', 'clearInterval'],
  });
});
afterEach(() => vi.useRealTimers());

it('knows no server time before the first answer, nor from an unreadable header', async () => {
  const { noteServerTime, serverTime } =
    await import('../src/shared/api/serverClock');
  expect(serverTime()).toBeUndefined();
  noteServerTime(null);
  noteServerTime('kiedyś');
  expect(serverTime()).toBeUndefined();
});

it('keeps this computer’s time when it differs by no more than a moment', async () => {
  const { noteServerTime, serverTime } =
    await import('../src/shared/api/serverClock');
  noteServerTime('Sat, 26 Dec 2026 10:00:01 GMT');
  expect(serverTime()).toBe(Date.now());
});

it('goes by the server’s clock when this computer’s is off', async () => {
  const { noteServerTime, serverTime } =
    await import('../src/shared/api/serverClock');
  noteServerTime('Sat, 26 Dec 2026 09:56:00 GMT');
  expect(serverTime()).toBe(Date.parse('2026-12-26T09:56:00.500Z'));
});

it('counts the session down past the time a computer slept', async () => {
  const { noteServerTime } = await import('../src/shared/api/serverClock');
  const { useRemainingSeconds } =
    await import('../src/features/workspace/useServerDraft');
  const now = Date.now();
  noteServerTime(new Date(now).toUTCString());
  const { result } = renderHook(() =>
    useRemainingSeconds(now + 20 * 60_000, now, performance.now()),
  );
  expect(result.current).toBe(20 * 60);
  // Ten minutes asleep: the wall clock went on, the page's own one did not.
  vi.setSystemTime(now + 10 * 60_000);
  act(() => vi.advanceTimersByTime(250));
  expect(result.current).toBeGreaterThan(9 * 60 + 55);
  expect(result.current).toBeLessThanOrEqual(10 * 60);
});
