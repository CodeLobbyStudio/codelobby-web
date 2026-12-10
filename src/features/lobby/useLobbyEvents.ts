import { useEffect, useState, useSyncExternalStore } from 'react';
import { session } from '../auth/session';
import {
  eventStreamParser,
  type StreamEvent,
} from '../../shared/api/eventStream';
import { ApiError, isRecord, openEventStream } from '../../shared/api/http';

/** What the lobby page knows from the live stream. */
export type LobbyLive = {
  /** The lobby's latest version; every change in the lobby raises it. */
  version?: number;
  /** The stream is open and has delivered an event, so polling can slow down. */
  connected: boolean;
};

/** Polling while the stream is open only catches what the stream might have missed. */
export const livePollMs = 30_000;
const defaultRetryMs = 3000;
const maxRetryMs = 60_000;
/** The server sends ": ping" every 20 s; this long without a byte means a dead connection. */
const silenceMs = 50_000;

/** A poll interval for a lobby resource: slower while the live stream is connected. */
export function lobbyPollMs(ms: number | undefined, live?: LobbyLive) {
  return ms === undefined || !live?.connected ? ms : Math.max(ms, livePollMs);
}

function lobbyVersion(event: StreamEvent, lobbyId: number) {
  if (event.type !== 'lobby' && event.type !== 'message') return undefined;
  let data: unknown;
  try {
    data = JSON.parse(event.data);
  } catch {
    return undefined;
  }
  if (!isRecord(data) || (data.lobbyId != null && data.lobbyId !== lobbyId))
    return undefined;
  const version = data.version ?? (/^\d+$/.test(event.id) && Number(event.id));
  return typeof version === 'number' &&
    Number.isSafeInteger(version) &&
    version >= 0
    ? version
    : undefined;
}

function onVisibility(change: () => void) {
  document.addEventListener('visibilitychange', change);
  return () => document.removeEventListener('visibilitychange', change);
}

const pageVisible = () => !document.hidden;

/** 403/404: not a member (or no such endpoint); 401: signed out; or not an event stream. */
function permanent(error: unknown) {
  return (
    error instanceof ApiError &&
    ([401, 403, 404].includes(error.status) ||
      error.code === 'INVALID_RESPONSE')
  );
}

/**
 * Follows GET /lobbies/{id}/events (text/event-stream, read with fetch so that it carries
 * the Bearer token) and returns the lobby's latest version. The stream reconnects after
 * the server's `retry:` time, doubling it after failed attempts up to a minute, and gives
 * up for good when the lobby refuses it; pass undefined to stay disconnected.
 *
 * Only a visible tab keeps the stream open, as the lobby polls only while visible too. The
 * browser allows six connections to one server at a time, shared by all its tabs, and each
 * open stream holds one for good: several lobby tabs in one window would otherwise use them
 * all and leave every other request of that server waiting.
 */
export function useLobbyEvents(lobbyId: number | undefined): LobbyLive {
  const [state, setState] = useState<LobbyLive & { lobbyId?: number }>({
    connected: false,
  });
  const visible = useSyncExternalStore(onVisibility, pageVisible, () => true);

  useEffect(() => {
    if (lobbyId === undefined || !visible) return;
    const id = lobbyId;
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retryMs = defaultRetryMs;
    let failures = 0;

    async function connect() {
      const token = await session.freshToken();
      if (!token || stop.signal.aborted) return;
      const attempt = new AbortController();
      const abort = () => attempt.abort();
      stop.signal.addEventListener('abort', abort, { once: true });
      let silence = setTimeout(abort, silenceMs);
      let delivered = false;
      let waitMs: number | undefined;
      try {
        const body = await openEventStream(
          `/lobbies/${id}/events`,
          token,
          attempt.signal,
        );
        const reader = body.getReader();
        attempt.signal.addEventListener(
          'abort',
          () => void reader.cancel().catch(() => {}),
          { once: true },
        );
        const decoder = new TextDecoder();
        const parser = eventStreamParser({
          onRetry: (ms) => {
            retryMs = Math.min(Math.max(ms, 500), maxRetryMs);
          },
          onEvent: (event) => {
            const version = lobbyVersion(event, id);
            if (version === undefined) return;
            delivered = true;
            failures = 0;
            setState((current) =>
              current.connected &&
              current.lobbyId === id &&
              current.version === version
                ? current
                : { lobbyId: id, version, connected: true },
            );
          },
        });
        while (!attempt.signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          clearTimeout(silence);
          silence = setTimeout(abort, silenceMs);
          parser.push(decoder.decode(value, { stream: true }));
        }
      } catch (error) {
        if (stop.signal.aborted) return;
        // The token ran out while the stream was closed: a new one from the session, then again.
        if (error instanceof ApiError && error.status === 401) {
          if (!(await session.renewAfterRejection(token))) return;
          waitMs = 0;
        } else if (permanent(error)) return;
        else if (error instanceof ApiError) waitMs = error.retryAfterMs;
      } finally {
        clearTimeout(silence);
        stop.signal.removeEventListener('abort', abort);
        attempt.abort();
        if (!stop.signal.aborted)
          setState((current) =>
            current.connected ? { ...current, connected: false } : current,
          );
      }
      if (stop.signal.aborted) return;
      // A closed stream that worked reconnects after `retry:`; failures back off.
      if (!delivered) failures++;
      const backoff = Math.min(
        maxRetryMs,
        retryMs * 2 ** Math.max(0, failures - 1),
      );
      const delay = Math.max(waitMs ?? 0, backoff) * (1 + Math.random() / 4);
      timer = setTimeout(() => void connect(), delay);
    }

    void connect();
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, [lobbyId, visible]);

  return state.lobbyId === lobbyId
    ? { version: state.version, connected: visible && state.connected }
    : { connected: false };
}
