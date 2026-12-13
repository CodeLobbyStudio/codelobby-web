import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../shared/api/http';
import { lobbyError } from './lobbyApi';

/** `outlives`: once sent, the action runs to its end also when the page is left. */
export function useLobbyAction({ outlives = false } = {}) {
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ message: string; code?: string }>();

  useEffect(
    () => () => {
      if (!outlives) request.current?.abort();
    },
    [outlives],
  );

  async function submit<T>(action: (signal: AbortSignal) => Promise<T>) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setFailure(undefined);
    try {
      const result = await action(controller.signal);
      if (!controller.signal.aborted) return result;
    } catch (error) {
      if (!controller.signal.aborted)
        setFailure({
          message: lobbyError(error),
          code: error instanceof ApiError ? error.code : undefined,
        });
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setPending(false);
      }
    }
  }

  /** Stops waiting for the action on its way: its result, if any, is dropped. */
  function cancel() {
    const current = request.current;
    if (!current) return;
    current.abort();
    request.current = null;
    setPending(false);
  }

  /** The error goes once what it was about is being changed. */
  const clear = useCallback(() => setFailure(undefined), []);

  return {
    pending,
    error: failure?.message ?? '',
    errorCode: failure?.code,
    submit,
    cancel,
    clear,
  };
}

/**
 * A `read` for useLobbyResource that gives back the very object it gave before when the new
 * answer says the same (compared as JSON). A lobby is asked again at every event of its live
 * stream and at every poll, mostly to hear nothing new: given the object it already has, React
 * leaves the page as it is, where a new one would render all of it again for no change on screen.
 * `first`: the answer the page was opened with (useLobbyResource's `initial`), kept the same way.
 */
export function unchangedAsBefore<T>(
  read: (signal: AbortSignal) => Promise<T>,
  first?: T,
) {
  let before: { text: string; value: T } | undefined =
    first === undefined
      ? undefined
      : { text: JSON.stringify(first), value: first };
  return async (signal: AbortSignal) => {
    const value = await read(signal);
    const text = JSON.stringify(value);
    if (before && before.text === text) return before.value;
    before = { text, value };
    return value;
  };
}

/** The longest wait between polls after failures, unless the server asks for more. */
const maxBackoffMs = 60_000;

/**
 * When to poll after the n-th failure in a row: as late as the server's Retry-After asks
 * ("throttled": not even a reload goes earlier), else pollMs doubled n - 1 times, up to
 * a minute.
 */
function retryAfterFailure(
  error: unknown,
  failures: number,
  pollMs: number,
): { delay: number; kind: 'retry' | 'throttled' } {
  if (error instanceof ApiError && error.retryAfterMs !== undefined)
    return { delay: Math.max(error.retryAfterMs, pollMs), kind: 'throttled' };
  return {
    delay: Math.max(
      pollMs,
      Math.min(maxBackoffMs, pollMs * 2 ** (failures - 1)),
    ),
    kind: 'retry',
  };
}

/**
 * Loads a resource and, with pollMs, keeps it fresh until shouldPoll says it is final.
 * Polling waits while the tab is hidden and catches up as soon as it is visible again;
 * failures back off (a 429's Retry-After, else doubling up to a minute). A change of
 * refreshKey (e.g. the lobby's live version) reloads at once, unless the server asked to
 * wait; requests never overlap, a reload asked for meanwhile follows the one on its way. Pass stable read and shouldPoll
 * functions: a new one restarts the resource. pollMs may change freely: the next poll is
 * moved, nothing is reloaded. `initial`: an answer already here (fetched ahead), shown from the
 * first render; it is read as always, and a `read` giving back the same object changes nothing.
 */
export function useLobbyResource<T>(
  read: (signal: AbortSignal) => Promise<T>,
  pollMs?: number,
  shouldPoll?: (value: T) => boolean,
  initialDelayMs?: number,
  refreshKey?: unknown,
  initial?: T,
) {
  const [data, setData] = useState<T | undefined>(initial);
  // With what was asked for: when that changes, the old failure says nothing about the new one.
  const [failed, setFailure] = useState<{
    message: string;
    code?: string;
    read: typeof read;
  }>();
  const failure = failed?.read === read ? failed : undefined;
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const interval = useRef(pollMs);
  const seenKey = useRef(refreshKey);
  const control = useRef<{ reload: () => void; reschedule: () => void }>(
    undefined,
  );

  useEffect(() => {
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // What the timer is for: the regular poll can move when pollMs changes, the rest not.
    let timerKind: 'start' | 'poll' | 'retry' | 'throttled' | undefined;
    let loading = false;
    let again = false;
    let due = false;
    let stopped = false;
    let failures = 0;
    let settledAt = 0;

    function wait(delay: number, kind: NonNullable<typeof timerKind>) {
      clearTimeout(timer);
      timerKind = kind;
      timer = setTimeout(() => {
        timerKind = undefined;
        request();
      }, delay);
    }

    // Loads now, or once the tab is visible again.
    function request() {
      if (document.hidden) due = true;
      else void load();
    }

    async function load() {
      clearTimeout(timer);
      timerKind = undefined;
      due = false;
      if (loading) {
        again = true;
        return;
      }
      loading = true;
      stopped = false;
      let next:
        { delay: number; kind: 'poll' | 'retry' | 'throttled' } | undefined;
      try {
        const value = await read(stop.signal);
        if (stop.signal.aborted) return;
        failures = 0;
        setData(value);
        setFailure(undefined);
        if (shouldPoll && !shouldPoll(value)) stopped = true;
        else if (interval.current !== undefined)
          next = { delay: interval.current, kind: 'poll' };
      } catch (error) {
        if (stop.signal.aborted) return;
        const code = error instanceof ApiError ? error.code : undefined;
        setFailure({ message: lobbyError(error), code, read });
        if (
          error instanceof ApiError &&
          ([401, 403, 404].includes(error.status) ||
            code === 'TASK_ALREADY_SUBMITTED')
        ) {
          setData(undefined);
          stopped = true;
        } else if (interval.current !== undefined) {
          failures++;
          next = retryAfterFailure(error, failures, interval.current);
        }
      } finally {
        loading = false;
        settledAt = Date.now();
      }
      if (again) {
        again = false;
        request();
      } else if (next) wait(next.delay, next.kind);
    }

    // A new refreshKey: load now, or with the poll the server asked to wait for.
    function reload() {
      if (timerKind !== 'throttled') request();
    }

    // pollMs changed: move the next regular poll, or start polling if there was none.
    function reschedule() {
      if (loading || stopped || due || (timerKind && timerKind !== 'poll'))
        return;
      clearTimeout(timer);
      timerKind = undefined;
      if (interval.current !== undefined)
        wait(Math.max(0, settledAt + interval.current - Date.now()), 'poll');
    }

    function onVisibility() {
      if (!document.hidden && due) void load();
    }

    control.current = { reload, reschedule };
    document.addEventListener('visibilitychange', onVisibility);
    if (initialDelayMs === undefined) void load();
    else wait(initialDelayMs, 'start');
    return () => {
      stop.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      control.current = undefined;
    };
  }, [read, revision, shouldPoll, initialDelayMs]);

  useEffect(() => {
    if (interval.current === pollMs) return;
    interval.current = pollMs;
    control.current?.reschedule();
  }, [pollMs]);

  useEffect(() => {
    if (Object.is(seenKey.current, refreshKey)) return;
    seenKey.current = refreshKey;
    control.current?.reload();
  }, [refreshKey]);

  return {
    data,
    error: failure?.message ?? '',
    errorCode: failure?.code,
    refresh,
  };
}
