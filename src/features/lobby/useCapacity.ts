import { useEffect } from 'react';
import { capacityApi, type Capacity } from './capacity';
import { useLobbyResource } from './useLobbyRequest';

/** The server's queue changes slowly: a visible page asks again every 30 s. */
export const capacityPollMs = 30_000;

/**
 * The server's grading capacity, loaded once and refreshed every 30 s while the tab is
 * visible (a hidden tab catches up when it shows again; failures back off). Undefined
 * while it loads and whenever the last request failed, so that every hint hides
 * itself instead of showing an error.
 */
export function useCapacity() {
  const { data, error } = useLobbyResource(capacityApi.read, capacityPollMs);
  // The last answer, for a hint shown again (the wizard's first step after another one): it is
  // there at once instead of coming in a moment later and pushing the page down.
  useEffect(() => {
    if (data) lastCapacity = data;
  }, [data]);
  return error ? undefined : (data ?? lastCapacity);
}

/** The server's last answer on this page (the capacity changes slowly). */
let lastCapacity: Capacity | undefined;

/** Asked for with the page that will show it, so that its line is there from the first picture. */
export async function fetchCapacityAhead() {
  lastCapacity ??= await capacityApi.read(new AbortController().signal);
}
