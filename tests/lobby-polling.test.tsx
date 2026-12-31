import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import {
  lobbyPollMs,
  useLobbyEvents,
} from '../src/features/lobby/useLobbyEvents';
import {
  unchangedAsBefore,
  useLobbyResource,
} from '../src/features/lobby/useLobbyRequest';
import { ApiError, getJson } from '../src/shared/api/http';

let hidden = false;

beforeEach(() => {
  hidden = false;
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
  });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (document as { hidden?: boolean }).hidden;
});

async function advance(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function show(visible: boolean) {
  act(() => {
    hidden = !visible;
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

it('waits while the tab is hidden and catches up as soon as it is visible', async () => {
  const read = vi.fn(async () => 1);
  renderHook(() => useLobbyResource(read, 2000));
  await advance();
  expect(read).toHaveBeenCalledTimes(1);

  // Hidden and back before a poll is due: nothing to catch up.
  show(false);
  show(true);
  await advance(1999);
  expect(read).toHaveBeenCalledTimes(1);
  await advance(1);
  expect(read).toHaveBeenCalledTimes(2);

  show(false);
  await advance(30_000);
  expect(read).toHaveBeenCalledTimes(2);
  show(true);
  await advance();
  expect(read).toHaveBeenCalledTimes(3);
  await advance(2000);
  expect(read).toHaveBeenCalledTimes(4);
});

it('waits as long as a 429 asks before polling again', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 'RATE_LIMITED', message: 'x' }), {
        status: 429,
        headers: { 'Retry-After': '7' },
      }),
    )
    .mockImplementation(
      async () => new Response(JSON.stringify({ ready: true })),
    );
  vi.stubGlobal('fetch', fetch);
  const read = (signal: AbortSignal) => getJson('/thing', 'token', signal);
  const { result, rerender } = renderHook(
    ({ version }: { version: number }) =>
      useLobbyResource(read, 2000, undefined, undefined, version),
    { initialProps: { version: 1 } },
  );
  await advance();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(result.current.errorCode).toBe('RATE_LIMITED');

  // Not even a new live version goes before the server's time.
  await advance(3000);
  rerender({ version: 2 });
  await advance(3999);
  expect(fetch).toHaveBeenCalledTimes(1);
  await advance(1);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.current.data).toEqual({ ready: true });
  expect(result.current.error).toBe('');
  // Back to the normal interval after a success.
  await advance(2000);
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('backs off after repeated failures, up to a minute', async () => {
  const read = vi.fn(async () => {
    throw new ApiError('HTTP_ERROR', 503);
  });
  renderHook(() => useLobbyResource(read, 10_000));
  await advance();
  expect(read).toHaveBeenCalledTimes(1);
  // 10 s, 20 s, 40 s, then never more than 60 s.
  for (const [wait, calls] of [
    [10_000, 2],
    [20_000, 3],
    [40_000, 4],
    [60_000, 5],
    [60_000, 6],
  ] as const) {
    await advance(wait - 1);
    expect(read).toHaveBeenCalledTimes(calls - 1);
    await advance(1);
    expect(read).toHaveBeenCalledTimes(calls);
  }
});

it('reloads at once for a new refresh key and only moves the next poll for a new interval', async () => {
  const read = vi.fn(async () => 1);
  const { rerender } = renderHook(
    ({ poll, version }: { poll: number; version?: number }) =>
      useLobbyResource(read, poll, undefined, undefined, version),
    { initialProps: { poll: 2000 } as { poll: number; version?: number } },
  );
  await advance();
  expect(read).toHaveBeenCalledTimes(1);

  rerender({ poll: 30_000 });
  await advance(2000);
  expect(read).toHaveBeenCalledTimes(1);

  rerender({ poll: 30_000, version: 4 });
  await advance();
  expect(read).toHaveBeenCalledTimes(2);
  rerender({ poll: 30_000, version: 4 });
  await advance(29_999);
  expect(read).toHaveBeenCalledTimes(2);
  await advance(1);
  expect(read).toHaveBeenCalledTimes(3);

  // A new version in a hidden tab waits for the tab, like polling.
  show(false);
  rerender({ poll: 30_000, version: 5 });
  await advance();
  expect(read).toHaveBeenCalledTimes(3);
  show(true);
  await advance();
  expect(read).toHaveBeenCalledTimes(4);

  // Back to fast polling (the stream dropped): the next poll is 2 s after the last one.
  await advance(10_000);
  rerender({ poll: 2000, version: 5 });
  await advance();
  expect(read).toHaveBeenCalledTimes(5);
});

it('asks once more after a load on its way instead of overlapping requests', async () => {
  const pending: ((value: number) => void)[] = [];
  const read = vi.fn(
    () => new Promise<number>((resolve) => pending.push(resolve)),
  );
  const { result, rerender } = renderHook(
    ({ version }: { version: number }) =>
      useLobbyResource(read, undefined, undefined, undefined, version),
    { initialProps: { version: 1 } },
  );
  await advance();
  rerender({ version: 2 });
  rerender({ version: 3 });
  await advance();
  expect(read).toHaveBeenCalledTimes(1);
  await act(async () => pending[0]!(1));
  expect(read).toHaveBeenCalledTimes(2);
  await act(async () => pending[1]!(3));
  expect(result.current.data).toBe(3);
  expect(read).toHaveBeenCalledTimes(2);
});

it('keeps the very object it has while the answers say the same', async () => {
  const answers = [{ people: 1 }, { people: 1 }, { people: 2 }, { people: 1 }];
  const asked = vi.fn(async () => answers.shift()!);
  const read = unchangedAsBefore(asked);
  const { result } = renderHook(() => useLobbyResource(read, 2000));
  await advance();
  const first = result.current.data;
  expect(first).toEqual({ people: 1 });

  // Asked again and answered the same: React is given the object it already has.
  await advance(2000);
  expect(asked).toHaveBeenCalledTimes(2);
  expect(result.current.data).toBe(first);

  await advance(2000);
  expect(result.current.data).toEqual({ people: 2 });

  // Compared with the answer before it, not with an earlier one.
  await advance(2000);
  expect(asked).toHaveBeenCalledTimes(4);
  expect(result.current.data).toEqual({ people: 1 });
  expect(result.current.data).not.toBe(first);
});

it('polls every 30 s at most while the live stream is connected', () => {
  expect(lobbyPollMs(2000, { connected: true, version: 3 })).toBe(30_000);
  expect(lobbyPollMs(2000, { connected: false, version: 3 })).toBe(2000);
  expect(lobbyPollMs(2000)).toBe(2000);
  expect(lobbyPollMs(undefined, { connected: true })).toBeUndefined();
});

function eventResponse() {
  const encoder = new TextEncoder();
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(value) {
      controller = value;
    },
  });
  return {
    response: new Response(body, {
      headers: { 'Content-Type': 'text/event-stream' },
    }),
    send: (text: string) => controller.enqueue(encoder.encode(text)),
    close: () => controller.close(),
  };
}

it('follows the lobby version and reconnects after the server’s retry time', async () => {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
  // No jitter, so that the waits can be checked exactly.
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const first = eventResponse();
  const second = eventResponse();
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(first.response)
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(second.response)
    .mockResolvedValue(new Response('', { status: 403 }));
  vi.stubGlobal('fetch', fetch);
  const { result, unmount } = renderHook(() => useLobbyEvents(17));
  await advance();
  expect(fetch).toHaveBeenCalledWith(
    '/api/lobbies/17/events',
    expect.objectContaining({
      headers: { Accept: 'text/event-stream', Authorization: 'Bearer token' },
    }),
  );
  expect(result.current).toEqual({ connected: false });

  await act(async () => {
    first.send('retry: 1000\n: ping\n\nevent: lobby\nid: 4\ndata: {"lob');
    first.send('byId":17,"version":4}\n\n');
  });
  expect(result.current).toEqual({ connected: true, version: 4 });
  await act(async () =>
    first.send('event: lobby\ndata: {"lobbyId":9,"version":99}\n\n'),
  );
  expect(result.current.version).toBe(4);

  // The server ends the stream: reconnect after retry: 1 s.
  await act(async () => first.close());
  expect(result.current).toEqual({ connected: false, version: 4 });
  await advance(999);
  expect(fetch).toHaveBeenCalledTimes(1);
  await advance(1);
  expect(fetch).toHaveBeenCalledTimes(2);
  // Failed attempts back off: 1 s, then 2 s.
  await advance(999);
  expect(fetch).toHaveBeenCalledTimes(2);
  await advance(1);
  expect(fetch).toHaveBeenCalledTimes(3);
  await advance(1999);
  expect(fetch).toHaveBeenCalledTimes(3);
  await advance(1);
  expect(fetch).toHaveBeenCalledTimes(4);
  await act(async () =>
    second.send('event: lobby\ndata: {"lobbyId":17,"version":6}\n\n'),
  );
  expect(result.current).toEqual({ connected: true, version: 6 });

  const signal = (fetch.mock.calls[3]![1] as RequestInit).signal!;
  unmount();
  expect(signal.aborted).toBe(true);
  await advance(120_000);
  expect(fetch).toHaveBeenCalledTimes(4);
});

it('closes the stream while the tab is hidden and opens it again when it is visible', async () => {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
  const first = eventResponse();
  const second = eventResponse();
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(first.response)
    .mockResolvedValueOnce(second.response);
  vi.stubGlobal('fetch', fetch);
  const { result } = renderHook(() => useLobbyEvents(17));
  await advance();
  await act(async () =>
    first.send('event: lobby\ndata: {"lobbyId":17,"version":4}\n\n'),
  );
  expect(result.current).toEqual({ connected: true, version: 4 });

  // A hidden tab gives its connection back and does not try again.
  show(false);
  expect((fetch.mock.calls[0]![1] as RequestInit).signal!.aborted).toBe(true);
  expect(result.current).toEqual({ connected: false, version: 4 });
  await advance(120_000);
  expect(fetch).toHaveBeenCalledTimes(1);

  show(true);
  await advance();
  expect(fetch).toHaveBeenCalledTimes(2);
  await act(async () =>
    second.send('event: lobby\ndata: {"lobbyId":17,"version":7}\n\n'),
  );
  expect(result.current).toEqual({ connected: true, version: 7 });
});

it('gives up for good when the lobby refuses the stream', async () => {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
  const fetch = vi.fn(async () => new Response('', { status: 404 }));
  vi.stubGlobal('fetch', fetch);
  const { result } = renderHook(() => useLobbyEvents(17));
  await advance(300_000);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(result.current).toEqual({ connected: false });
});
