import { afterEach, expect, it, vi } from 'vitest';
import {
  getJson,
  openEventStream,
  readJson,
  postJson,
  retryAfterMs,
} from '../src/shared/api/http';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('times out a request without automatically retrying it', async () => {
  vi.useFakeTimers();
  const fetch = vi.fn(
    (_url, options) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        );
      }),
  );
  vi.stubGlobal('fetch', fetch);
  const result = expect(
    postJson('/auth/login', {}, undefined, 100),
  ).rejects.toMatchObject({ code: 'TIMEOUT' });
  await vi.advanceTimersByTimeAsync(100);
  await result;
  expect(fetch).toHaveBeenCalledTimes(1);
});
it('handles non-JSON failures without showing an HTML proxy error', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(new Response('<html>Error</html>', { status: 502 })),
  );
  await expect(postJson('/auth/login', {})).rejects.toMatchObject({
    code: 'HTTP_ERROR',
    status: 502,
  });
});
it('keeps every digit of a long number it only prints', () => {
  const read = readJson(
    '{"input":[90,2880067194370816121],"expected":-9223372036854775808,"id":17,"ms":1.5}',
  ) as { input: unknown[]; id: number };
  expect(JSON.stringify(read)).toBe(
    '{"input":[90,2880067194370816121],"expected":-9223372036854775808,"id":17,"ms":1.5}',
  );
  expect(read.id).toBe(17);
  // Written out in a text, such a number is a text.
  expect(readJson('{"code":"1234567890123456789"}')).toEqual({
    code: '1234567890123456789',
  });
});
it('keeps a 429 Retry-After on the error, as seconds or as a date', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'RATE_LIMITED', message: 'x' }), {
          status: 429,
          headers: { 'Retry-After': '7' },
        }),
      )
      .mockResolvedValueOnce(
        new Response('Too many', {
          status: 429,
          headers: { 'Retry-After': '12' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'BUSY' }), { status: 503 }),
      ),
  );
  await expect(getJson('/lobbies/1', 'token')).rejects.toMatchObject({
    code: 'RATE_LIMITED',
    status: 429,
    retryAfterMs: 7000,
  });
  await expect(getJson('/lobbies/1', 'token')).rejects.toMatchObject({
    code: 'HTTP_ERROR',
    retryAfterMs: 12000,
  });
  await expect(getJson('/lobbies/1', 'token')).rejects.toMatchObject({
    code: 'BUSY',
    retryAfterMs: undefined,
  });
  const now = Date.parse('2026-12-14T18:00:00Z');
  expect(retryAfterMs('Mon, 14 Dec 2026 18:00:30 GMT', now)).toBe(30000);
  expect(retryAfterMs('Mon, 14 Dec 2026 17:00:00 GMT', now)).toBe(0);
  expect(retryAfterMs('soon', now)).toBeUndefined();
  expect(retryAfterMs(null, now)).toBeUndefined();
});
it('opens an event stream with the Bearer token and rejects other responses', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response('data: 1\n\n', {
        headers: { 'Content-Type': 'text/event-stream;charset=UTF-8' },
      }),
    )
    .mockResolvedValueOnce(new Response('{}', { status: 200 }))
    .mockResolvedValueOnce(
      new Response('', { status: 429, headers: { 'Retry-After': '5' } }),
    );
  vi.stubGlobal('fetch', fetch);
  const signal = new AbortController().signal;
  const body = await openEventStream('/lobbies/3/events', 'token', signal);
  expect(await new Response(body).text()).toBe('data: 1\n\n');
  expect(fetch).toHaveBeenCalledWith(
    '/api/lobbies/3/events',
    expect.objectContaining({
      headers: { Accept: 'text/event-stream', Authorization: 'Bearer token' },
      signal,
    }),
  );
  await expect(
    openEventStream('/lobbies/3/events', 'token', signal),
  ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  await expect(
    openEventStream('/lobbies/3/events', 'token', signal),
  ).rejects.toMatchObject({ status: 429, retryAfterMs: 5000 });
});
