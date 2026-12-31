import { devicesApi, type Device } from './api/devicesApi';

/**
 * Where the account is signed in, as last read, with whose it is: „Konto i bezpieczeństwo” opens with its
 * list at once, not growing as it comes. The page still asks for its own. Never shown to another account.
 */
let known: { user: number; list: Device[] } | undefined;
let asked: { user: number; at: number } | undefined;

/** How long a list got ready ahead is not asked for again (ms). */
const freshMs = 5000;

export function rememberDevices(user: number, list: Device[]) {
  known = { user, list };
}

export function knownDevices(user: number | undefined) {
  return known?.user === user ? known?.list : undefined;
}

/** The list got ready before its page is picked in the profile's switch. A failure is not shown. */
export async function warmDevices(user: number) {
  const now = performance.now();
  if (asked?.user === user && now - asked.at < freshMs) return;
  asked = { user, at: now };
  try {
    rememberDevices(user, await devicesApi.list(new AbortController().signal));
  } catch {
    asked = undefined;
  }
}
