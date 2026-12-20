import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiError } from '../../shared/api/http';
import { serverTime } from '../../shared/api/serverClock';
import type { Workspace } from '../lobby/lobbyApi';
import type { RunSnapshot } from './runTypes';
import { textMark, writeUnsaved, type UnsavedCopy } from './workspaceDrafts';

export type SaveDraft = (
  snapshot: RunSnapshot,
  revision: number,
  keepalive: boolean,
) => Promise<number>;

/** The files a person writes in, as they are saved. */
export function editableFiles(workspace: Workspace): RunSnapshot['files'] {
  return workspace.files
    .filter((file) => file.role === 'EDITABLE')
    .map(({ path, content }) => ({ path, content }));
}

/** Nothing more can be saved: the task is handed in, or the session is over. */
const closing = ['TASK_ALREADY_SUBMITTED', 'LOBBY_NOT_ACTIVE'];
/** What the server will never take, however often it is sent: only another text can be saved. */
const notTaken = [
  'INVALID_RUN_FILES',
  'VALIDATION_ERROR',
  'PAYLOAD_TOO_LARGE',
  // A file over 256 KiB is refused as the request is read, before its files are looked at.
  'INVALID_REQUEST_BODY',
];
/** How long the hand-in waits to hear of a newer text: a slow line must not hold it back. */
const askMs = 2500;
/** How many unanswered saves are remembered (their short marks only). */
const rememberedSaves = 200;

const codeOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.code : '';

/**
 * The person's code saved on the server as they type. Each save names the version it was made from,
 * and the server refuses one made from another. That happens in two ways:
 *  - an answer got lost: the server has our own text already. The task is read again, its version
 *    taken, and saving goes on by itself;
 *  - the task was changed in another window: only the person knows which text is the right one
 *    (`clash`: what the server has; `keepMine`, or the page takes the other).
 * Until the server has it, the code is also kept in the tab (workspaceDrafts.ts).
 */
export function useServerDraft({
  snapshot,
  data,
  copyKey,
  kept,
  save,
  reread,
  ended,
  ending = false,
}: {
  snapshot: RunSnapshot;
  /** The task as the server gave it. */
  data: Workspace;
  copyKey: string | undefined;
  /** The session's last seconds. */
  ending?: boolean;
  /** The copy this tab kept before the page was loaded again; the editor starts from it. */
  kept: UnsavedCopy | undefined;
  save: SaveDraft | undefined;
  /** The task as the server has it now. */
  reread: ((signal: AbortSignal) => Promise<Workspace>) | undefined;
  ended: boolean;
}) {
  const signature = useMemo(
    () => JSON.stringify(snapshot.files),
    [snapshot.files],
  );
  const [first] = useState(() => {
    const there = JSON.stringify(editableFiles(data));
    const now = data.draftRevision ?? 0;
    if (!kept) return { signature: there, clash: undefined, revision: now };
    // What the server has is newer than what the copy was written from, and none of its own saves.
    if (
      kept.revision < now &&
      there !== JSON.stringify(kept.files) &&
      !kept.sent.includes(textMark(there))
    )
      // Until the question is answered the code stays what it was written from: loaded once more,
      // the page has to ask again, not save it over the other text.
      return { signature: there, clash: data, revision: kept.revision };
    // A save of this tab may have come after the task was read: what is there now is not known.
    const unsure =
      kept.revision > now || (kept.revision === now && kept.sent.length > 0);
    return {
      signature: unsure ? undefined : there,
      clash: undefined,
      revision: Math.max(kept.revision, now),
    };
  });
  const latest = useRef({ snapshot, signature });
  const persistent = useRef({
    revision: first.revision,
    /** The text the server has; not known from the moment a save goes out until its answer. */
    signature: first.signature,
    pending: undefined as Promise<boolean> | undefined,
    sent: kept?.sent ?? [],
    clash: first.clash,
    closed: false,
    /** Handed in, or replaced by the other text: nothing here is to be kept or saved any more. */
    finished: false,
    refused: undefined as string | undefined,
  });
  const [savedSignature, setSavedSignature] = useState(first.signature);
  const [failed, setFailed] = useState(false);
  const [clash, setClash] = useState(first.clash);
  const [closed, setClosed] = useState<string>();
  const [refused, setRefused] = useState(false);
  const dirty = savedSignature !== signature;
  const atRisk =
    !!save && !ended && !closed && (clash !== undefined || (failed && dirty));

  useLayoutEffect(() => {
    latest.current = { snapshot, signature };
  }, [snapshot, signature]);

  /** The code not on the server yet, kept in the tab; nothing to keep once it is there. */
  const keepCopy = useCallback(() => {
    const current = persistent.current;
    if (!save || current.finished) return;
    const { snapshot: code, signature: text } = latest.current;
    writeUnsaved(
      copyKey,
      text === current.signature
        ? undefined
        : { revision: current.revision, files: code.files, sent: current.sent },
    );
  }, [copyKey, save]);

  /** The server has this text, under this version. */
  const stored = useCallback(
    (revision: number, text: string) => {
      const current = persistent.current;
      current.revision = revision;
      current.signature = text;
      current.sent = [];
      current.refused = undefined;
      setSavedSignature(text);
      setFailed(false);
      setRefused(false);
      keepCopy();
    },
    [keepCopy],
  );

  /** Whether what the server has was written here: the text now, the last saved, or one on its way. */
  const isOurs = useCallback((text: string) => {
    const current = persistent.current;
    return (
      text === latest.current.signature ||
      text === current.signature ||
      current.sent.includes(textMark(text))
    );
  }, []);

  /** Another window's text: from here on the person says which one stays. */
  const ask = useCallback(
    (there: Workspace) => {
      persistent.current.clash = there;
      setClash(there);
      keepCopy();
    },
    [keepCopy],
  );

  /** Handed in, or put away for the other text: this one is done with. */
  const finish = useCallback(() => {
    persistent.current.finished = true;
    writeUnsaved(copyKey, undefined);
  }, [copyKey]);

  const flush = useCallback(
    async (keepalive = false) => {
      const current = persistent.current;
      const over = () =>
        !save ||
        ended ||
        !!current.clash ||
        current.closed ||
        current.finished ||
        latest.current.signature === current.refused;
      if (over()) return;
      // On leaving there is no later try: one more now, also after a save that failed.
      if (current.pending && !(await current.pending) && !keepalive) return;
      if (current.pending || over()) return;
      if (latest.current.signature === current.signature) return;

      const close = (code: string) => {
        current.closed = true;
        setClosed(code);
        if (code === 'TASK_ALREADY_SUBMITTED') finish();
        return false;
      };

      const send = async (again: boolean): Promise<boolean> => {
        const outgoing = latest.current;
        const before = current.signature;
        const know = (text: string | undefined) => {
          current.signature = text;
          setSavedSignature(text);
        };
        // Known as ours before it goes: its answer may be lost, or the page loaded again meanwhile.
        const mark = textMark(outgoing.signature);
        current.sent = [
          ...current.sent.filter((other) => other !== mark),
          mark,
        ].slice(-rememberedSaves);
        know(undefined);
        keepCopy();
        try {
          const revision = await save!(
            outgoing.snapshot,
            current.revision,
            keepalive,
          );
          stored(revision, outgoing.signature);
          return true;
        } catch (failure) {
          const code = codeOf(failure);
          if (closing.includes(code)) return close(code);
          const refusal = notTaken.includes(code);
          // Refused for certain, so the server still has what it had. Any other answer leaves that
          // open: the save may be there, and going back to the old text has to be saved as well.
          if (refusal || code === 'DRAFT_VERSION_MISMATCH') {
            current.sent = current.sent.filter((other) => other !== mark);
            know(before);
          }
          if (code === 'DRAFT_VERSION_MISMATCH' && reread) return settle(again);
          if (refusal) current.refused = outgoing.signature;
          setRefused(refusal);
          setFailed(true);
          return false;
        }
      };

      /** Refused as made from an old version: is the newer one our own save, or another text? */
      const settle = async (again: boolean): Promise<boolean> => {
        let there: Workspace;
        try {
          there = await reread!(new AbortController().signal);
        } catch (failure) {
          const code = codeOf(failure);
          if (closing.includes(code)) return close(code);
          setFailed(true);
          return false;
        }
        const text = JSON.stringify(editableFiles(there));
        if (!isOurs(text)) {
          ask(there);
          return false;
        }
        stored(there.draftRevision ?? current.revision, text);
        // What was typed since that save goes now, made from the version just read.
        if (latest.current.signature === text || !again) return true;
        return send(false);
      };

      const request = send(true).finally(() => {
        current.pending = undefined;
      });
      current.pending = request;
      await request;
    },
    [ask, ended, finish, isOurs, keepCopy, reread, save, stored],
  );

  /**
   * Before the hand-in, which cannot be taken back: is there not a newer text from another window?
   * False when there is one, and the person is asked. When the server does not say (soon), the
   * hand-in goes on.
   */
  const check = useCallback(
    async (signal: AbortSignal) => {
      const current = persistent.current;
      if (current.clash) return false;
      if (!save || !reread) return true;
      let there: Workspace | undefined;
      try {
        there = await Promise.race([
          reread(signal),
          new Promise<undefined>((go) =>
            window.setTimeout(() => go(undefined), askMs),
          ),
        ]);
      } catch (failure) {
        if (signal.aborted || closing.includes(codeOf(failure))) throw failure;
        return true;
      }
      if (
        there?.draftRevision === undefined ||
        // An answer from before our last save is no news.
        there.draftRevision <= current.revision ||
        isOurs(JSON.stringify(editableFiles(there)))
      )
        return true;
      ask(there);
      return false;
    },
    [ask, isOurs, reread, save],
  );

  /** Of the two texts the one in this window stays: it is saved over the other. */
  function keepMine() {
    const current = persistent.current;
    if (!current.clash) return;
    const there = current.clash;
    current.clash = undefined;
    setClash(undefined);
    stored(
      there.draftRevision ?? current.revision,
      JSON.stringify(editableFiles(there)),
    );
  }

  useEffect(() => {
    if (!save || !dirty || ended || clash || closed) return;
    const timer = window.setTimeout(
      () => void flush(),
      failed && !refused ? 2500 : 350,
    );
    return () => window.clearTimeout(timer);
  }, [clash, closed, dirty, ended, failed, flush, refused, save, signature]);

  // Every three seconds also while the person types on: that must not put a save off for long. In
  // the session's last seconds every second: what is on the server then is what is handed in.
  useEffect(() => {
    if (!save || !dirty || ended || clash || closed) return;
    const retry = window.setInterval(() => void flush(), ending ? 1000 : 3000);
    return () => window.clearInterval(retry);
  }, [clash, closed, dirty, ended, ending, flush, save]);

  // Closing the tab ends the copy kept in it too, so the browser asks first.
  useEffect(() => {
    if (!atRisk) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!persistent.current.finished) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [atRisk]);

  // The copy in the tab follows the typing by a moment (not on every key).
  useEffect(() => {
    if (!save) return;
    const timer = window.setTimeout(keepCopy, 300);
    return () => window.clearTimeout(timer);
  }, [clash, failed, keepCopy, save, savedSignature, signature]);

  useEffect(() => {
    if (!save) return;
    const flushInBackground = () => {
      keepCopy();
      if (!ended) void flush(true);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushInBackground();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flushInBackground);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flushInBackground);
    };
  }, [ended, flush, keepCopy, save]);

  /** Leaving the editor: the last words are kept in the tab and sent. */
  const leave = useCallback(() => {
    keepCopy();
    void flush(true);
  }, [flush, keepCopy]);
  // Also when no link was pressed (the browser's back).
  useEffect(() => leave, [leave]);

  return {
    dirty,
    failed: failed && dirty,
    refused: refused && dirty,
    /** The server does not have all of it (yet), and could still take it. */
    unsaved: !!save && !ended && !closed && (dirty || clash !== undefined),
    clash,
    closed,
    keepMine,
    check,
    finish,
    leave,
  };
}

/** So far apart, the time left counted here and by the server's clock are not the same (ms). */
const asleepMs = 3000;

/** `arrivedAt`: when the server said its time was `serverNow`, by the page's clock (arrival.ts). */
export function useRemainingSeconds(
  endsAt?: number,
  serverNow?: number,
  arrivedAt?: number,
) {
  const [deadline] = useState(() => {
    if (endsAt === undefined || !Number.isFinite(endsAt)) return null;
    if (serverNow === undefined || !Number.isFinite(serverNow))
      return performance.now() + endsAt - Date.now();
    return (arrivedAt ?? performance.now()) + endsAt - serverNow;
  });
  const [seconds, setSeconds] = useState(() => timeLeft(deadline));

  useEffect(() => {
    if (deadline === null || endsAt === undefined) return;
    let end = deadline;
    const update = () => {
      // The page's own clock stands still while a computer sleeps: the server's does not.
      const now = serverTime();
      const real = now === undefined ? undefined : endsAt - now;
      if (
        real !== undefined &&
        Math.abs(real - (end - performance.now())) > asleepMs
      )
        end = performance.now() + real;
      setSeconds(timeLeft(end));
    };
    const ticker = window.setInterval(update, 250);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(ticker);
      document.removeEventListener('visibilitychange', update);
    };
  }, [deadline, endsAt]);

  return seconds;
}

function timeLeft(deadline: number | null) {
  return deadline === null
    ? null
    : Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
}
