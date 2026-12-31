import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sessionFlagKey } from '../src/features/auth/earlySession';

const answer = (body: unknown, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
const busy = (seconds: number) =>
  answer({ code: 'RATE_LIMIT_EXCEEDED', message: 'wait' }, 429, {
    'Retry-After': String(seconds),
  });
const person = {
  id: 17,
  email: 'profile@example.com',
  createdAt: '2026-10-30T00:00:00Z',
  firstName: 'Anna',
  lastName: 'Kowalska',
  studentNumber: null,
};

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  window.localStorage.setItem(sessionFlagKey, '1');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

/** The site as it opens, with a session, its renewals and sign-outs answered in this order. */
async function open(renewals: Response[], signOuts: Response[] = []) {
  const asked: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) => {
      asked.push(path);
      return Promise.resolve(
        path.endsWith('/auth/refresh')
          ? renewals.shift()!
          : path.endsWith('/auth/logout')
            ? (signOuts.shift() ?? answer({}))
            : answer(person),
      );
    }),
  );
  const { session } = await import('../src/features/auth/session');
  const times = (what = '/refresh') =>
    asked.filter((path) => path.endsWith(what)).length;
  return { session, times };
}

it('waits its turn when the whole class opens the site at once, and then goes in', async () => {
  const { session, times } = await open([
    busy(2),
    busy(1),
    answer({ accessToken: 'a' }),
  ]);
  const restored = session.restore();
  await vi.advanceTimersByTimeAsync(1900);
  // Not a lost connection: the page still says it is loading.
  expect(session.getSnapshot().status).toBe('initializing');
  expect(times()).toBe(1);
  await vi.advanceTimersByTimeAsync(1200);
  await restored;
  expect(times()).toBe(3);
  expect(session.getSnapshot().status).toBe('authenticated');
});

it('says so at last when its turn does not come', async () => {
  const { session, times } = await open([busy(60), busy(60), busy(60)]);
  const restored = session.restore();
  await vi.advanceTimersByTimeAsync(61_000);
  await restored;
  expect(times()).toBe(2);
  expect(session.getSnapshot().status).toBe('unavailable');
});

it('gives up its turn when the person signs out meanwhile', async () => {
  const { session, times } = await open([
    busy(2),
    answer({ accessToken: 'a' }),
    answer({}),
  ]);
  const restored = session.restore();
  await vi.advanceTimersByTimeAsync(500);
  session.logout();
  await vi.advanceTimersByTimeAsync(5000);
  await restored;
  expect(times()).toBe(1);
  expect(session.getAccessToken()).toBeNull();
  expect(session.getSnapshot().status).toBe('anonymous');
});

it('signs out on the server too when the whole class leaves at once', async () => {
  const { session, times } = await open(
    [answer({ accessToken: 'a' })],
    [busy(1), busy(1)],
  );
  await session.restore();
  session.logout();
  // Here at once, whatever the server says.
  expect(session.getSnapshot().status).toBe('anonymous');
  await vi.advanceTimersByTimeAsync(2500);
  expect(times('/logout')).toBe(3);
});

it('never signs out the next person at that computer', async () => {
  const { session, times } = await open(
    [answer({ accessToken: 'a' })],
    [busy(5)],
  );
  await session.restore();
  session.logout();
  await vi.advanceTimersByTimeAsync(500);
  await session.login('b');
  await vi.advanceTimersByTimeAsync(20_000);
  expect(times('/logout')).toBe(1);
  expect(session.getSnapshot().status).toBe('authenticated');
});
