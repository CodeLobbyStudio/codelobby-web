import { useSyncExternalStore } from 'react';
import { ApiError, postSession } from '../../shared/api/http';
import { refreshPath, sessionFlagKey } from './earlySession';
import { serverTime } from '../../shared/api/serverClock';
import {
  getProfile,
  updateProfile,
  type ProfileDetails,
  type UserProfile,
} from './api/profileApi';

/**
 * The signed-in person, like in big apps: a short access token kept only in memory (scripts on
 * the page cannot find it in storage), and the session itself in an HttpOnly cookie the server
 * set. Before the token runs out, and when the page opens, the cookie buys a new one. A flag in
 * localStorage only says "a session was opened here", so anonymous visitors make no request and
 * other tabs follow signing in and out.
 */
type SessionState =
  | { status: 'anonymous' | 'initializing' | 'unavailable' }
  | { status: 'authenticated'; user: UserProfile };

const flagKey = sessionFlagKey;
/** The longest a page waits by itself when the server is asked too often: its limits count by the minute. */
const patienceMs = 70_000;
/** Renew this long before the token runs out. */
const renewEarlyMs = 60_000;

function flagged() {
  try {
    return window.localStorage.getItem(flagKey) === '1';
  } catch {
    return false;
  }
}

function flag(on: boolean) {
  try {
    if (on) window.localStorage.setItem(flagKey, '1');
    else window.localStorage.removeItem(flagKey);
  } catch {
    // Without storage the session still works in this tab.
  }
}

// The old way kept the token in sessionStorage: nothing is read from there any more.
try {
  window.sessionStorage.removeItem('codelobby.accessToken');
} catch {
  // Storage unavailable.
}

const anonymous: SessionState = { status: 'anonymous' };
let state: SessionState = flagged() ? { status: 'initializing' } : anonymous;
let accessToken: string | null = null;
let expiresAt = 0;
let renewTimer: ReturnType<typeof setTimeout> | undefined;
let renewing: Promise<string> | null = null;
/** Grows with every sign-out, so that a renewal still waiting its turn gives up. */
let ended = 0;
let verification: AbortController | null = null;
/** Asked for as the site opened, before its first render (main.tsx). */
let askedEarly = false;
const listeners = new Set<() => void>();

function setState(next: SessionState) {
  state = next;
  listeners.forEach((listener) => listener());
}

/** What the token says of itself; nothing when it cannot be read. */
function claims(token: string): { exp?: unknown; sub?: unknown } {
  try {
    const payload = token.split('.')[1] ?? '';
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return (JSON.parse(json) ?? {}) as { exp?: unknown; sub?: unknown };
  } catch {
    return {};
  }
}

/** When the token runs out (its exp), in ms; 0 when it cannot be read. */
function expiry(token: string) {
  const { exp } = claims(token);
  return typeof exp === 'number' ? exp * 1000 : 0;
}

/** The token is of another account than the one on the page (signed in to in another tab). */
function ofAnother(token: string) {
  const { sub } = claims(token);
  return (
    state.status === 'authenticated' &&
    (typeof sub === 'string' || typeof sub === 'number') &&
    String(sub) !== String(state.user.id)
  );
}

/**
 * The end of a token is the server's time. By a clock set some 15 minutes ahead each new token would
 * be over at once: every request would renew it first, and a save made as the page closes would
 * never go.
 */
const timeNow = () => serverTime() ?? Date.now();

function useToken(token: string) {
  accessToken = token;
  expiresAt = expiry(token);
  clearTimeout(renewTimer);
  if (expiresAt) {
    const wait = Math.max(10_000, expiresAt - timeNow() - renewEarlyMs);
    renewTimer = setTimeout(() => void renew().catch(() => {}), wait);
  }
}

function forget() {
  ended++;
  verification?.abort();
  verification = null;
  accessToken = null;
  expiresAt = 0;
  renewing = null;
  clearTimeout(renewTimer);
}

/** Signed out here or by the server's answer: no request. */
function endLocally() {
  forget();
  flag(false);
  setState(anonymous);
}

function readToken(data: unknown) {
  const token =
    data && typeof data === 'object' && 'accessToken' in data
      ? (data as { accessToken: unknown }).accessToken
      : undefined;
  if (typeof token !== 'string' || !token.trim())
    throw new ApiError('INVALID_RESPONSE');
  return token;
}

/**
 * Asks the server about the session. It counts these by address, and a whole class behind one is one
 * address: told to wait (429), the page waits and asks again instead of giving up. A moment by chance
 * on top, so that they do not all come back at once. No more once the session has changed meanwhile.
 */
async function askInTurn(path: string) {
  const now = ended;
  let waited = 0;
  for (;;) {
    try {
      return await postSession(path, {});
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 429) throw error;
      const wait = (error.retryAfterMs ?? 1000) + Math.random() * 1500;
      if (waited + wait > patienceMs) throw error;
      waited += wait;
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (now !== ended) throw error;
    }
  }
}

/**
 * A new access token for the session cookie, once at a time however many callers ask. An ended
 * session signs out; a network failure leaves the session as it is (and is thrown).
 */
function renew(): Promise<string> {
  if (!renewing) {
    renewing = askInTurn(refreshPath)
      .then((data) => {
        const token = readToken(data);
        if (ofAnother(token)) {
          // The page goes on as that account; whoever asked was asking for the one before.
          void verify(token).catch(() => {});
          throw new ApiError('ACCOUNT_CHANGED');
        }
        useToken(token);
        return token;
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) endLocally();
        throw error;
      })
      .finally(() => {
        renewing = null;
      });
  }
  return renewing;
}

async function verify(token: string, signal?: AbortSignal) {
  // Somebody signs in: a sign-out still waiting its turn would now end their session.
  ended++;
  verification?.abort();
  const controller = new AbortController();
  verification = controller;
  // The caller's end is this one's too; by hand, as Safari has AbortSignal.any only from 17.4.
  const requestSignal = controller.signal;
  if (signal?.aborted) controller.abort(signal.reason);
  signal?.addEventListener('abort', () => controller.abort(signal.reason), {
    once: true,
  });
  setState({ status: 'initializing' });
  try {
    const user = await getProfile(token, requestSignal);
    requestSignal.throwIfAborted();
    useToken(token);
    flag(true);
    setState({ status: 'authenticated', user });
  } catch (error) {
    const rejected = error instanceof ApiError && error.status === 401;
    // Asked before forget(), which ends this request too.
    const { aborted } = requestSignal;
    if (verification === controller) {
      forget();
      // The server has signed the person in (the code or the link is used up, the cookie set);
      // only the profile did not come. „Spróbuj ponownie” asks for it, no new code is needed.
      const signedIn = !rejected && !aborted;
      flag(signedIn);
      setState(signedIn ? { status: 'unavailable' } : anonymous);
    }
    if (rejected) throw new ApiError('SESSION_REJECTED', error.status);
    throw error;
  } finally {
    if (verification === controller) verification = null;
  }
}

/** The signed-in person's profile as the server now has it, after a change of theirs. */
async function replaceUser(
  change: (token: string) => Promise<UserProfile>,
  signal: AbortSignal,
) {
  const current = state;
  if (current.status !== 'authenticated')
    throw new ApiError('SESSION_REJECTED', 401);
  const user = await session.call(change);
  signal.throwIfAborted();
  if (state !== current) throw new DOMException('Aborted', 'AbortError');
  if (user.id !== current.user.id) throw new ApiError('INVALID_RESPONSE');
  setState({ status: 'authenticated', user });
  return user;
}

export const session = {
  /** Signed in (the server set the session cookie): the token's profile is loaded. */
  login(token: string, signal?: AbortSignal) {
    return verify(token, signal);
  },
  saveProfile(details: ProfileDetails, signal: AbortSignal) {
    return replaceUser(
      (token) => updateProfile(token, details, signal),
      signal,
    );
  },
  /**
   * The same, started before the first picture is made and not after it: every signed-in page
   * waits for the answer. App, which asks when it is there, then leaves it at this one asking.
   */
  restoreEarly() {
    askedEarly = true;
    return session.restore();
  },
  restoredEarly() {
    return askedEarly;
  },
  /** When the page opens: the session cookie, if a session was opened here, signs in again. */
  async restore() {
    if (
      verification ||
      renewing ||
      (state.status !== 'initializing' && state.status !== 'unavailable')
    )
      return;
    if (!flagged()) {
      setState(anonymous);
      return;
    }
    setState({ status: 'initializing' });
    let token: string;
    try {
      token = await renew();
    } catch (error) {
      // Ended, by the server or by the person meanwhile: signed out already. Unreachable: "Spróbuj ponownie".
      if (flagged() && !(error instanceof ApiError && error.status === 401))
        setState({ status: 'unavailable' });
      return;
    }
    try {
      await verify(token);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        flag(true);
        setState({ status: 'unavailable' });
      }
    }
  },
  /** Signs out on this device: the server ends the session and drops the cookie. */
  logout() {
    endLocally();
    // Were it given up at the first refusal, the session would stay open on a school's computer.
    void askInTurn('/auth/logout').catch(() => {});
  },
  /** Signs out on every device ("Wyloguj ze wszystkich urządzeń"), this one too. */
  async logoutEverywhere(signal?: AbortSignal) {
    const token = await session.freshToken();
    if (!token) throw new ApiError('SESSION_REJECTED', 401);
    await postSession('/auth/logout-everywhere', {}, signal, token);
    endLocally();
  },
  /** A token good for at least half a minute more (renewed first when needed); null when signed out. */
  /**
   * The token, when it is good for half a minute more, right away (no waiting: a save while the
   * page closes must start at once); null when it needs renewing first.
   */
  usableToken(): string | null {
    const token = session.getAccessToken();
    // A token without a readable end (exp) is used until the server refuses it.
    return token && (!expiresAt || expiresAt - timeNow() > 30_000)
      ? token
      : null;
  },
  async freshToken(): Promise<string | null> {
    const token = session.getAccessToken();
    if (session.usableToken()) return token;
    if (!token && !flagged()) return null;
    try {
      return await renew();
    } catch {
      return session.getAccessToken();
    }
  },
  /**
   * The server refused this token (401): a new one, if the session still works; otherwise the
   * person is signed out and there is none.
   */
  async renewAfterRejection(token: string): Promise<string | null> {
    const current = session.getAccessToken();
    if (current && current !== token) return current;
    try {
      return await renew();
    } catch {
      // Ended (signed out by renew) or unreachable for now (the session stays).
      return null;
    }
  },
  /**
   * A call with the person's token: a usable one at once, a renewed one when the server refused
   * it. Signed out (no session) is SESSION_REJECTED.
   */
  async call<T>(send: (token: string) => Promise<T>): Promise<T> {
    const token = session.usableToken() ?? (await session.freshToken());
    if (!token) throw new ApiError('SESSION_REJECTED', 401);
    try {
      return await send(token);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
      const renewed = await session.renewAfterRejection(token);
      if (!renewed) throw error;
      return await send(renewed);
    }
  },
  /** A new access token the server gave with a new session (after a new password). */
  adoptToken(token: string) {
    useToken(token);
  },
  /** The profile as the server has it now (e.g. after the address changed elsewhere). */
  async reload(signal?: AbortSignal) {
    const current = state;
    if (current.status !== 'authenticated') return;
    const user = await session.call((token) =>
      getProfile(token, signal ?? new AbortController().signal),
    );
    if (state === current) setState({ status: 'authenticated', user });
  },
  getAccessToken() {
    return accessToken;
  },
  getCurrentUser() {
    return state.status === 'authenticated' ? state.user : null;
  },
  getSnapshot() {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

// Another tab signed in or out: follow it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== flagKey) return;
    if (event.newValue === '1' && state.status === 'anonymous') {
      setState({ status: 'initializing' });
      void session.restore();
    } else if (event.newValue === null && state.status === 'authenticated') {
      // The flag is the other tab's: never written here. A tab that slept hears of a sign-out late,
      // when someone may have signed in again since.
      forget();
      if (flagged()) {
        setState({ status: 'initializing' });
        void session.restore();
      } else setState(anonymous);
    }
  });
}

export function useSession() {
  return useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    () => anonymous,
  );
}
