import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCountdown } from '../src/features/auth/useCountdown';

describe('the wait before sending a link again', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts a new wait from its full length, however long ago the last one ended', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const { result, rerender } = renderHook(
      ({ until, since }) => useCountdown(until, since),
      { initialProps: { until: 1_060_000, since: 1_000_000 } },
    );
    expect(result.current).toBe(60);

    // Five minutes later the link goes again: 60 s, not the minutes that went by meanwhile.
    vi.setSystemTime(1_300_000);
    rerender({ until: 1_360_000, since: 1_300_000 });
    expect(result.current).toBe(60);
  });

  it('shows the right number as soon as a slowed-down tab is visible again', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const { result } = renderHook(() => useCountdown(1_060_000, 1_000_000));
    expect(result.current).toBe(60);

    // The tab was hidden for 30 s and its timer has not run yet.
    vi.setSystemTime(1_030_000);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe(30);
  });
});
