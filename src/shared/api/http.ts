import {
  refreshPath,
  takeEarlySession,
} from '../../features/auth/earlySession';
import { apiBaseUrl } from './config';
import { noteServerTime } from './serverClock';

export type ApiErrorResponse = {
  code: string;
  message: string;
  timestamp: string;
};

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly status = 0,
    message = code,
    /** How long the server asked to wait before the next try (a 429's Retry-After). */
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The request went out and no answer came: the server may have done what it was asked for. */
export function noAnswer(failure: unknown) {
  return (
    failure instanceof ApiError &&
    (['NETWORK_ERROR', 'TIMEOUT', 'INVALID_RESPONSE'].includes(failure.code) ||
      failure.status >= 500)
  );
}

/** Retry-After in milliseconds: whole seconds or an HTTP date; undefined when absent or malformed. */
export function retryAfterMs(header: string | null, now = Date.now()) {
  const value = header?.trim();
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Number(value) * 1000;
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

function apiUrl(path: string) {
  return `${apiBaseUrl.replace(/\/$/, '')}${path}`;
}

export function postJson(
  path: string,
  body: unknown,
  signal?: AbortSignal,
  timeoutMs = 15000,
  token?: string,
) {
  return requestJson(path, { method: 'POST', body, token }, signal, timeoutMs);
}

/**
 * A sign-in call that sends and keeps the session cookie (the HttpOnly one the server sets for
 * /api/auth): logging in, a provider's code, a link from an e-mail, refreshing, signing out.
 */
export function postSession(
  path: string,
  body: unknown,
  signal?: AbortSignal,
  token?: string,
) {
  return requestJson(
    path,
    {
      method: 'POST',
      body,
      token,
      credentials: 'same-origin',
      // The renewal the page asked for as it opened, if it did: its answer is read here.
      asked: path === refreshPath && !token ? takeEarlySession() : undefined,
    },
    signal,
  );
}

/** `credentials`: also sends the session cookie (for /api/auth). */
export function getJson(
  path: string,
  token?: string,
  signal?: AbortSignal,
  credentials?: RequestCredentials,
) {
  return requestJson(path, { method: 'GET', token, credentials }, signal);
}

export function putJson(
  path: string,
  body: unknown,
  token: string,
  keepalive: boolean,
  signal?: AbortSignal,
) {
  const json = JSON.stringify(body);
  return requestJson(
    path,
    {
      method: 'PUT',
      body,
      token,
      keepalive:
        keepalive && new TextEncoder().encode(json).byteLength <= 60_000,
    },
    signal,
  );
}

/** `credentials`: also sends the session cookie (for /api/auth). */
export function deleteJson(
  path: string,
  token: string | undefined,
  signal?: AbortSignal,
  credentials?: RequestCredentials,
) {
  return requestJson(path, { method: 'DELETE', token, credentials }, signal);
}

async function requestJson(
  path: string,
  request:
    | {
        method: 'POST' | 'PUT';
        body: unknown;
        token?: string;
        keepalive?: boolean;
        credentials?: RequestCredentials;
        /** This very request, sent already: its answer on the way (earlySession.ts). */
        asked?: Promise<Response>;
      }
    | {
        method: 'GET' | 'DELETE';
        token?: string;
        credentials?: RequestCredentials;
      },
  signal?: AbortSignal,
  timeoutMs = 15000,
): Promise<unknown> {
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const body = 'body' in request ? request : undefined;
  try {
    const early = body?.asked;
    const response = await (early
      ? // Sent without this call's signal: its time limit and its caller's stop end the wait all the same.
        Promise.race([
          early,
          new Promise<never>((_, reject) => {
            controller.signal.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            );
          }),
        ])
      : fetch(apiUrl(path), {
          method: request.method,
          headers: {
            Accept: 'application/json',
            ...(body && { 'Content-Type': 'application/json' }),
            ...(request.token && { Authorization: `Bearer ${request.token}` }),
          },
          body: body && JSON.stringify(body.body),
          keepalive: body?.keepalive ?? false,
          credentials: request.credentials ?? 'omit',
          signal: controller.signal,
        }));
    // An answer that came a while ago tells the server's time as of then: the next one will.
    if (!early) noteServerTime(response.headers?.get('Date') ?? null);
    // Nothing to read (e.g. signing out).
    if (response.status === 204) return null;
    const retryAfter = response.ok
      ? undefined
      : retryAfterMs(response.headers.get('Retry-After'));
    let data: unknown;
    try {
      data = readJson(await response.text());
    } catch {
      if (controller.signal.aborted)
        throw new DOMException('Aborted', 'AbortError');
      throw new ApiError(
        response.ok ? 'INVALID_RESPONSE' : 'HTTP_ERROR',
        response.status,
        undefined,
        retryAfter,
      );
    }
    if (!response.ok) {
      const code =
        isRecord(data) && typeof data.code === 'string'
          ? data.code
          : 'HTTP_ERROR';
      const message =
        isRecord(data) && typeof data.message === 'string'
          ? data.message
          : code;
      throw new ApiError(code, response.status, message, retryAfter);
    }
    return data;
  } catch (error) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (timedOut) throw new ApiError('TIMEOUT');
    if (error instanceof ApiError) throw error;
    throw new ApiError('NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

/**
 * Opens a text/event-stream with the same base URL and Bearer token as the JSON calls and
 * returns its body; the caller reads it and ends it through the signal. A failed status is
 * an ApiError (with its Retry-After), and a response that is not an event stream (an older
 * backend, a proxy's error page) is INVALID_RESPONSE.
 */
export async function openEventStream(
  path: string,
  token: string,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method: 'GET',
      headers: {
        Accept: 'text/event-stream',
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
      credentials: 'omit',
      signal,
    });
  } catch {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    throw new ApiError('NETWORK_ERROR');
  }
  const type = response.headers.get('Content-Type') ?? '';
  if (!response.ok || !response.body || !type.includes('text/event-stream')) {
    void response.body?.cancel().catch(() => {});
    throw new ApiError(
      response.ok ? 'INVALID_RESPONSE' : 'HTTP_ERROR',
      response.status,
      undefined,
      retryAfterMs(response.headers.get('Retry-After')),
    );
  }
  return response.body;
}

/** A whole number of sixteen digits or more: past 2^53 a JavaScript number cannot hold them all. */
const longNumber = /\d{16}/;

/** Newer than the types of the language this project is built for. */
type PreciseJson = {
  parse(
    text: string,
    reviver: (
      key: string,
      value: unknown,
      context?: { source?: string },
    ) => unknown,
  ): unknown;
  rawJSON?: (text: string) => unknown;
};

/**
 * The answer's data. A `long` past 2^53 (in the tests' values) keeps every digit: it is only
 * printed, and JSON.stringify writes it as it came. A browser without this rounds it, as before.
 */
export function readJson(text: string): unknown {
  const { rawJSON } = JSON as unknown as PreciseJson;
  if (!rawJSON || !longNumber.test(text)) return JSON.parse(text);
  return (JSON as unknown as PreciseJson).parse(text, (_key, value, context) =>
    typeof value === 'number' &&
    !Number.isSafeInteger(value) &&
    context?.source &&
    /^-?\d+$/.test(context.source)
      ? rawJSON(context.source)
      : value,
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
