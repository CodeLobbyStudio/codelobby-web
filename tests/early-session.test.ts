import { afterEach, expect, it, vi } from 'vitest';
import {
  earlySessionName,
  earlySessionSource,
  sessionFlagKey,
  takeEarlySession,
} from '../src/features/auth/earlySession';
import { ApiError, postSession } from '../src/shared/api/http';

const page = window as unknown as Record<string, unknown>;
const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

afterEach(() => {
  delete page[earlySessionName];
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Runs the page's first lines as the browser would. */
const runFirstLines = () => new Function(earlySessionSource('/api/'))();

it('asks for the renewal as the page opens, only where a session was opened', () => {
  const fetched = vi.fn(() => Promise.resolve(answer({ accessToken: 'a' })));
  vi.stubGlobal('fetch', fetched);
  runFirstLines();
  expect(fetched).not.toHaveBeenCalled();
  expect(page[earlySessionName]).toBeUndefined();
  window.localStorage.setItem(sessionFlagKey, '1');
  runFirstLines();
  // The very request the site's own code sends (http.ts).
  expect(fetched).toHaveBeenCalledExactlyOnceWith('/api/auth/refresh', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: '{}',
    credentials: 'same-origin',
  });
  expect(page[earlySessionName]).toBeInstanceOf(Promise);
});

it('leaves the page as it was when its first lines cannot ask', () => {
  window.localStorage.setItem(sessionFlagKey, '1');
  vi.stubGlobal('fetch', () => {
    throw new TypeError('no fetch here');
  });
  expect(runFirstLines).not.toThrow();
  expect(takeEarlySession()).toBeUndefined();
});

it('reads that answer in the first renewal instead of asking again, and asks by itself after', async () => {
  const fetched = vi.fn(() => Promise.resolve(answer({ accessToken: 'b' })));
  vi.stubGlobal('fetch', fetched);
  page[earlySessionName] = Promise.resolve(answer({ accessToken: 'a' }));
  await expect(postSession('/auth/refresh', {})).resolves.toEqual({
    accessToken: 'a',
  });
  expect(fetched).not.toHaveBeenCalled();
  expect(page[earlySessionName]).toBeUndefined();
  await expect(postSession('/auth/refresh', {})).resolves.toEqual({
    accessToken: 'b',
  });
  expect(fetched).toHaveBeenCalledTimes(1);
});

it('tells an ended session and a lost connection apart, as when it asks itself', async () => {
  vi.stubGlobal('fetch', vi.fn());
  page[earlySessionName] = Promise.resolve(
    answer({ code: 'SESSION_EXPIRED', message: 'Sesja wygasła' }, 401),
  );
  await expect(postSession('/auth/refresh', {})).rejects.toMatchObject({
    code: 'SESSION_EXPIRED',
    status: 401,
  });
  const lost = Promise.reject(new TypeError('Failed to fetch'));
  lost.catch(() => undefined);
  page[earlySessionName] = lost;
  const failure = await postSession('/auth/refresh', {}).catch((e) => e);
  expect(failure).toBeInstanceOf(ApiError);
  expect((failure as ApiError).code).toBe('NETWORK_ERROR');
  expect(fetch).not.toHaveBeenCalled();
});

it('is not used for any other request, nor long after the page opened', async () => {
  const fetched = vi.fn(() => Promise.resolve(answer({ ok: true })));
  vi.stubGlobal('fetch', fetched);
  page[earlySessionName] = Promise.resolve(answer({ accessToken: 'a' }));
  await postSession('/auth/login', { email: 'a@b.pl' });
  expect(fetched).toHaveBeenCalledTimes(1);
  expect(page[earlySessionName]).toBeInstanceOf(Promise);
  vi.spyOn(performance, 'now').mockReturnValue(60_000);
  expect(takeEarlySession()).toBeUndefined();
  expect(page[earlySessionName]).toBeUndefined();
});
