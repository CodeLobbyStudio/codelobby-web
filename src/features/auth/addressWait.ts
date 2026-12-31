import { useSyncExternalStore } from 'react';

/**
 * How long an address must wait before another password link may go to it: when the wait began
 * and when it ends (ms, from the clock). It belongs to the address, not to a screen: going back to
 * the form, to the login page and back, or typing the address again finds the same wait.
 *
 * Kept in this page's memory only (no storage), each entry dropped as soon as its wait ends. The
 * server keeps the real limit (it answers 429 with Retry-After): a new tab or a refreshed page
 * that does not know a wait learns it from that answer.
 */
export type AddressWait = { since: number; until: number };

const waits = new Map<string, AddressWait>();
const endings = new Map<string, number>();
const listeners = new Set<() => void>();

function keyOf(address: string) {
  return address.trim().toLowerCase();
}

function changed() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The address must wait this long (as the server said: after a link, or in its 429). */
export function startAddressWait(address: string, seconds: number) {
  const key = keyOf(address);
  if (!key || !(seconds > 0)) return;
  const now = Date.now();
  const wait = { since: now, until: now + seconds * 1000 };
  waits.set(key, wait);
  window.clearTimeout(endings.get(key));
  endings.set(
    key,
    window.setTimeout(() => {
      if (waits.get(key) !== wait) return;
      waits.delete(key);
      endings.delete(key);
      changed();
    }, wait.until - now),
  );
  changed();
}

/** The address's wait, if one is known; it changes when a new wait starts or this one ends. */
export function useAddressWait(address: string): AddressWait | undefined {
  const key = keyOf(address);
  return useSyncExternalStore(
    subscribe,
    () => waits.get(key),
    () => undefined,
  );
}

/** Tests: forget every wait. */
export function forgetAddressWaits() {
  for (const timer of endings.values()) window.clearTimeout(timer);
  waits.clear();
  endings.clear();
  changed();
}
