import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTransitionNavigate } from '../../app/pageTransition';
import { PageMessage } from '../../shared/components/PageMessage';
import { RootMark } from '../../app/RootMark';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import { ApiError } from '../../shared/api/http';
import { useSession } from '../auth/session';
import { maxJavaFileBytes } from '../lobby/javaTaskConfig';
import { lobbyError, type Workspace } from '../lobby/lobbyApi';
import { useLobbyAction, useLobbyResource } from '../lobby/useLobbyRequest';
import { arrivalOf } from './arrival';
import { TaskWorkspace } from './TaskWorkspace';
import { noPublicTests } from './workspaceNotes';
import { WorkspaceLoading } from './WorkspaceLoading';
import { RunMark, RunResults, RunStatus } from './RunResults';
import type { RunOutcome, RunResult, RunSnapshot } from './runTypes';
import { readDrafts, readUnsaved, writeDrafts } from './workspaceDrafts';
import { useDocumentTitle } from '../../app/useDocumentTitle';
import {
  editableFiles,
  useRemainingSeconds,
  useServerDraft,
  type SaveDraft,
} from './useServerDraft';

type Run = { outcome: RunOutcome; snapshot: RunSnapshot };
type Exit = {
  to: string;
  label: string;
  confirm?: boolean;
  /** What the page gone back to needs, fetched before the click (TransitionLink). */
  ahead?: () => Promise<unknown>;
};
type Execute = (
  snapshot: RunSnapshot,
  signal: AbortSignal,
) => Promise<RunResult>;
type Submit = (snapshot: RunSnapshot, signal: AbortSignal) => Promise<unknown>;

/** How long the lobby is waited for once the solution is handed in (ms). */
const lobbyWaitMs = 1500;

export function RunWorkspacePage({
  scope,
  load,
  initial,
  execute,
  submit,
  saveDraft,
  reread,
  sessionEnded,
  endsAt,
  hostPreview,
  exit,
}: {
  scope: readonly (string | number)[];
  load: (signal: AbortSignal) => Promise<Workspace>;
  /** The task when it is already here (fetched ahead): shown from the first render. */
  initial?: Workspace;
  execute: Execute;
  submit?: Submit;
  saveDraft?: SaveDraft;
  /** The task as the server has it now (asked when a save is refused). */
  reread?: (signal: AbortSignal) => Promise<Workspace>;
  sessionEnded?: boolean;
  /** When the session ends as known now: the host may have added time since the task was opened. */
  endsAt?: number;
  hostPreview?: boolean;
  exit: Exit;
}) {
  const session = useSession();
  // The text saved in another window, taken in place of the one here: the editor starts anew.
  const [taken, setTaken] = useState<{ data: Workspace; round: number }>();
  const {
    data: loaded,
    error,
    errorCode,
    refresh,
  } = useLobbyResource(
    load,
    undefined,
    undefined,
    undefined,
    undefined,
    initial,
  );
  const data = taken?.data ?? loaded;
  const draftKey =
    data && session.status === 'authenticated'
      ? `codelobby.workspace.${JSON.stringify([session.user.id, ...scope, data.taskVersionId])}`
      : undefined;

  if (errorCode === 'TASK_ALREADY_SUBMITTED') {
    return (
      <PageMessage
        title="Rozwiązanie oddane"
        actions={
          <Link className="codelobby-button button--primary" to={exit.to}>
            Wróć do lobby
          </Link>
        }
      >
        Prowadzący ma już Twój kod. Wynik pojawi się w lobby, gdy udostępni
        oceny.
      </PageMessage>
    );
  }

  if (error && !data) {
    return (
      <PageMessage
        title="Nie udało się otworzyć zadania"
        announce
        actions={
          <>
            <Button onClick={refresh}>Spróbuj ponownie</Button>
            <Link className="codelobby-button button--secondary" to={exit.to}>
              {exit.confirm ? 'Wróć do lobby' : exit.label}
            </Link>
          </>
        }
      >
        {error}
      </PageMessage>
    );
  }

  return (
    <section className="workspace-page">
      {error && (
        <>
          <RootMark has="workspace-page-alert" />
          <Alert title={error} variant="error" announce />
          <Link className="workspace-back" to={exit.to}>
            <Icon name="arrowLeft" />{' '}
            {exit.confirm ? 'Wróć do lobby' : exit.label}
          </Link>
          <Button variant="secondary" onClick={refresh}>
            Spróbuj ponownie
          </Button>
        </>
      )}
      {data ? (
        <WorkspaceEditor
          key={`${draftKey ?? data.taskVersionId}/${taken?.round ?? 0}`}
          data={data}
          draftKey={draftKey}
          execute={execute}
          submit={data.canSubmit ? submit : undefined}
          saveDraft={
            data.canSubmit && data.draftRevision !== undefined
              ? saveDraft
              : undefined
          }
          reread={reread}
          onTake={(other) =>
            setTaken((current) => ({
              data: other,
              round: (current?.round ?? 0) + 1,
            }))
          }
          sessionEnded={sessionEnded}
          endsAt={endsAt}
          hostPreview={hostPreview}
          exit={exit}
        />
      ) : (
        !error && <WorkspaceLoading label="Ładowanie zadania…" />
      )}
      {(data || !error) && <RootMark has="workspace-page-ide" />}
    </section>
  );
}

/** How long a run or a hand-in waits for its turn: the server gives a run about a minute at most. */
const turnMs = 70_000;

/**
 * The server lets one execution in at a time for each person, and one stopped here goes on there
 * for a while. The next one is refused before anything is done with it, so it is sent again until
 * its turn comes, instead of telling someone who pressed once that they try too often.
 */
async function inTurn<T>(send: () => Promise<T>, signal: AbortSignal) {
  const until = performance.now() + turnMs;
  for (;;) {
    try {
      return await send();
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.code !== 'RATE_LIMIT_EXCEEDED' ||
        performance.now() > until
      )
        throw error;
      const wait = Math.min(error.retryAfterMs ?? 1000, 10_000);
      await new Promise((go) => setTimeout(go, wait));
      signal.throwIfAborted();
    }
  }
}

function WorkspaceEditor({
  data,
  draftKey,
  execute,
  submit,
  saveDraft,
  reread,
  onTake,
  sessionEnded,
  endsAt,
  hostPreview,
  exit,
}: {
  data: Workspace;
  draftKey?: string;
  execute: Execute;
  submit?: Submit;
  saveDraft?: SaveDraft;
  reread?: (signal: AbortSignal) => Promise<Workspace>;
  /** The text of another window instead of the one here. */
  onTake: (other: Workspace) => void;
  sessionEnded?: boolean;
  /** When the session ends as known now: the host may have added time since the task was opened. */
  endsAt?: number;
  hostPreview?: boolean;
  exit: Exit;
}) {
  const open = useTransitionNavigate();
  useDocumentTitle(data.title);
  // Typed before the page was loaded again and not on the server yet: the editor starts from it.
  const [kept] = useState(() =>
    saveDraft
      ? readUnsaved(
          draftKey,
          editableFiles(data).map(({ path }) => path),
        )
      : undefined,
  );
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    if (kept)
      return Object.fromEntries(
        kept.files
          .filter(({ path, content }) =>
            data.files.some(
              (file) => file.path === path && file.content !== content,
            ),
          )
          .map(({ path, content }) => [path, content]),
      );
    return !saveDraft || !data.draftRevision
      ? readDrafts(draftKey, data.files)
      : {};
  });
  const [editorFiles] = useState(() =>
    data.files.map((file) => ({
      ...file,
      content: drafts[file.path] ?? file.content,
    })),
  );
  const [lastRun, setLastRun] = useState<Run>();
  const [stopped, setStopped] = useState(false);
  const action = useLobbyAction();
  const submission = useLobbyAction();
  const [closedByHost, setClosedByHost] = useState(false);
  const seconds = useRemainingSeconds(
    endsAt ?? data.endsAt,
    data.serverNow,
    arrivalOf(data),
  );
  const ended = !!sessionEnded || closedByHost || seconds === 0;
  const filesByPath = new Map(data.files.map((file) => [file.path, file]));
  const updateDraft = useCallback(
    (path: string, content: string) => {
      const original = data.files.find((file) => file.path === path)?.content;
      setDrafts((current) => {
        if (content !== original) return { ...current, [path]: content };
        const next = { ...current };
        delete next[path];
        return next;
      });
    },
    [data.files],
  );

  const initialFiles = useMemo(() => editableFiles(data), [data]);
  const snapshot = useMemo<RunSnapshot>(
    () => ({
      taskVersionId: data.taskVersionId,
      files: initialFiles.map(({ path, content }) => ({
        path,
        content: drafts[path] ?? content,
      })),
    }),
    [data.taskVersionId, drafts, initialFiles],
  );
  const autosave = useServerDraft({
    snapshot,
    data,
    copyKey: draftKey,
    kept,
    save: saveDraft,
    reread,
    ended,
    ending: seconds !== null && seconds <= 6,
  });
  const { clash } = autosave;
  const [taking, setTaking] = useState(false);
  const [notTaken, setNotTaken] = useState('');

  /**
   * The other window's text, as it is now: it may have gone on since the question came up, so
   * what was read then is never taken instead.
   */
  async function takeOther() {
    if (!reread || taking) return;
    setTaking(true);
    setNotTaken('');
    try {
      const now = await reread(new AbortController().signal);
      autosave.finish();
      onTake(now);
    } catch (failure) {
      setNotTaken(lobbyError(failure));
      setTaking(false);
    }
  }
  const tooLarge =
    autosave.refused &&
    snapshot.files.some(
      ({ content }) =>
        new TextEncoder().encode(content).byteLength > maxJavaFileBytes,
    );

  useEffect(() => {
    if (!saveDraft) writeDrafts(draftKey, drafts);
    else if (!autosave.dirty) writeDrafts(draftKey, {});
  }, [autosave.dirty, draftKey, drafts, saveDraft]);

  /**
   * Handed in: the lobby as it is now is waited for here, for a moment at most, so that the page
   * changes into it and not into an empty one.
   */
  async function handedIn() {
    writeDrafts(draftKey, {});
    autosave.finish();
    await Promise.race([
      exit.ahead?.().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, lobbyWaitMs)),
    ]);
  }
  function returnAfterSubmission() {
    open(exit.to, { replace: true });
  }

  async function run() {
    if (ended) return;
    setLastRun(undefined);
    setStopped(false);
    const result = await action.submit(async (signal) => {
      try {
        return await inTurn(() => execute(snapshot, signal), signal);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'LOBBY_NOT_ACTIVE')
          setClosedByHost(true);
        if (
          error instanceof ApiError &&
          error.code === 'TASK_ALREADY_SUBMITTED'
        ) {
          await handedIn();
          return 'submitted';
        }
        throw error;
      }
    });
    if (result === 'submitted') {
      returnAfterSubmission();
      return;
    }
    if (result) setLastRun({ outcome: { kind: 'result', result }, snapshot });
  }

  async function submitSolution() {
    if (!submit || ended) return;
    const saved = await submission.submit(async (signal) => {
      try {
        // Another window may have a newer text: asked about before the only hand-in there is.
        if (!(await autosave.check(signal)))
          throw new ApiError('DRAFT_VERSION_MISMATCH');
        await inTurn(() => submit(snapshot, signal), signal);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'LOBBY_NOT_ACTIVE')
          setClosedByHost(true);
        // A lost response or another tab may have completed the only submission.
        if (
          !(error instanceof ApiError) ||
          error.code !== 'TASK_ALREADY_SUBMITTED'
        ) {
          throw error;
        }
      }
      await handedIn();
      return true;
    });
    if (saved) returnAfterSubmission();
  }

  const stale =
    lastRun?.snapshot.files.some(({ path, content }) => {
      const current = drafts[path] ?? filesByPath.get(path)?.content;
      return current !== content;
    }) ?? false;

  return (
    <TaskWorkspace
      title={data.title}
      description={data.description}
      files={editorFiles}
      onEdit={updateDraft}
      exit={{
        ...exit,
        beforeLeave: autosave.leave,
        unsaved: autosave.unsaved,
      }}
      seconds={seconds}
      ended={ended}
      hostPreview={hostPreview}
      draftMessage={
        saveDraft && !ended
          ? clash
            ? 'Kod się nie zapisuje'
            : autosave.closed
              ? autosave.closed === 'TASK_ALREADY_SUBMITTED'
                ? 'Rozwiązanie jest już oddane'
                : 'Sesja się skończyła'
              : autosave.refused
                ? tooLarge
                  ? 'Plik ma ponad 256 KiB: kod się nie zapisuje'
                  : 'Serwer nie przyjmuje tego kodu'
                : autosave.failed
                  ? 'Problem z zapisem. Ponawiamy.'
                  : autosave.dirty
                    ? 'Zapisywanie…'
                    : 'Kod zapisany'
          : undefined
      }
      draftTone={
        clash || autosave.closed || autosave.failed
          ? 'problem'
          : autosave.dirty
            ? 'saving'
            : 'saved'
      }
      endedNote={
        submit &&
        (autosave.dirty
          ? 'Do oceny trafiła ostatnia zapisana wersja kodu.'
          : 'Zapisany kod zostanie automatycznie oddany do oceny.')
      }
      notice={
        clash && !ended ? (
          <WhichText
            busy={taking}
            error={notTaken}
            onMine={autosave.keepMine}
            onOther={() => void takeOther()}
          />
        ) : (
          !ended && !data.canRun && submit && <p>{noPublicTests}</p>
        )
      }
      running={action.pending}
      runningLabel="Uruchamianie testów…"
      runCommand={`Uruchomienie testów publicznych${
        data.tests.length ? ` (${data.tests.length})` : ''
      }`}
      onStop={() => {
        action.cancel();
        setStopped(true);
      }}
      onRun={data.canRun ? () => void run() : undefined}
      submission={
        submit
          ? {
              pending: submission.pending,
              error: submission.error,
              clear: submission.clear,
              confirm: () => void submitSolution(),
            }
          : undefined
      }
      runStatus={
        lastRun?.outcome.kind === 'result' && !action.pending ? (
          <RunStatus
            status={lastRun.outcome.result.status}
            passed={lastRun.outcome.result.passedTests}
            total={lastRun.outcome.result.totalTests}
          />
        ) : undefined
      }
      resultsMark={
        lastRun?.outcome.kind === 'result' ? (
          <RunMark verdict={lastRun.outcome.result.status} />
        ) : undefined
      }
      results={
        <>
          {action.error && (
            <Alert title={action.error} variant="error" announce />
          )}
          {action.pending && (
            <p className="run-line workspace-run-progress" role="status">
              Uruchamianie testów…
            </p>
          )}
          {stopped && <p className="run-line run-exit">Proces zatrzymany</p>}
          {lastRun && (
            <RunResults
              outcome={lastRun.outcome}
              tests={data.tests}
              cpuLimitMs={data.cpuLimitMs}
              stale={stale}
            />
          )}
        </>
      }
    />
  );
}

/**
 * The same task was written in another window (or on another device): both texts are safe, and the
 * person says which one stays. Until then nothing is saved over either.
 */
function WhichText({
  busy,
  error,
  onMine,
  onOther,
}: {
  busy: boolean;
  /** Why the other text could not be read. */
  error: string;
  onMine: () => void;
  onOther: () => void;
}) {
  return (
    <div className="workspace-which" role="alert">
      <p>
        W innym oknie zapisano inną wersję tego kodu. Wybierz, która zostaje.
        {error && ` ${error}`}
      </p>
      <Button variant="secondary" disabled={busy} onClick={onMine}>
        Zostaw tę z tego okna
      </Button>
      <Button variant="secondary" disabled={busy} onClick={onOther}>
        Wczytaj tamtą
      </Button>
    </div>
  );
}
