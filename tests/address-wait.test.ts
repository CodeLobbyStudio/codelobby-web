import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  forgetAddressWaits,
  startAddressWait,
  useAddressWait,
} from '../src/features/auth/addressWait';

describe('the wait before another password link to an address', () => {
  afterEach(() => {
    forgetAddressWaits();
    vi.useRealTimers();
  });

  it('belongs to the address, whatever its letters or spaces, and goes when it ends', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const { result } = renderHook(() => useAddressWait(' Ada@Poczta.pl'));
    expect(result.current).toBeUndefined();

    act(() => startAddressWait('ada@poczta.pl', 60));
    expect(result.current).toEqual({ since: 1_000_000, until: 1_060_000 });

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current).toBeUndefined();
  });

  it('takes the server at its word: a new wait replaces the one known', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const { result } = renderHook(() => useAddressWait('ada@poczta.pl'));
    act(() => startAddressWait('ada@poczta.pl', 60));
    vi.setSystemTime(1_030_000);
    act(() => startAddressWait('ada@poczta.pl', 42));
    expect(result.current).toEqual({ since: 1_030_000, until: 1_072_000 });
    // The first wait's end does not end the second one.
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(result.current?.until).toBe(1_072_000);
  });

  it('keeps other addresses free', () => {
    const { result } = renderHook(() => useAddressWait('ola@poczta.pl'));
    act(() => startAddressWait('ada@poczta.pl', 60));
    expect(result.current).toBeUndefined();
  });
});
