import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

const server = Date.parse('2026-12-26T10:00:00Z');

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ now: server, toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const token = (end: number) =>
  `h.${btoa(JSON.stringify({ sub: '1', exp: Math.floor(end / 1000) }))}.s`;

it('uses a token to the end the server gave it, by the server’s clock', async () => {
  // This computer is an hour ahead: by its own clock every new token would be over at once.
  vi.setSystemTime(server + 60 * 60_000);
  const { noteServerTime } = await import('../src/shared/api/serverClock');
  const { session } = await import('../src/features/auth/session');
  noteServerTime(new Date(server).toUTCString());
  const profile = {
    id: 1,
    email: 'ada@poczta.pl',
    createdAt: '2026-12-17T00:00:00Z',
    firstName: 'Ada',
    lastName: 'Nowak',
    studentNumber: null,
    academic: null,
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(profile))),
  );
  const good = token(server + 15 * 60_000);
  await session.login(good);
  expect(session.getAccessToken()).toBe(good);
  expect(session.usableToken()).toBe(good);
  // 20 s to its end by the server: renewed first.
  vi.setSystemTime(server + 60 * 60_000 + 15 * 60_000 - 20_000);
  expect(session.usableToken()).toBeNull();
});

it('never says more minutes than the session has', async () => {
  const { useSessionTime } = await import('../src/features/lobby/sessionTime');
  const { result } = renderHook(() =>
    useSessionTime(new Date(server + 30 * 60_000 + 900).toISOString(), 30),
  );
  expect(result.current.minutes).toBe(30);
  expect(result.current.share).toBe(1);
});

it('blames letters only when nothing else is wrong with a path', async () => {
  const { lettersProblem } =
    await import('../src/features/workspace/javaSourcePath');
  expect(lettersProblem('src/Samogłoski.java')).toMatch(/polskich znaków/);
  expect(lettersProblem('src/Moja klasa.java')).toMatch(/spacji/);
  expect(lettersProblem('src\\Solution.java')).toBeUndefined();
  expect(lettersProblem('src/Solution(1).java')).toBeUndefined();
  expect(lettersProblem('src/Solution.java')).toBeUndefined();
});
