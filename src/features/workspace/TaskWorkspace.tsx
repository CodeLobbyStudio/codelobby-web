import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { ContextMenu } from '../../shared/components/ContextMenu';
import { Icon } from '../../shared/components/Icon';
import { TransitionLink } from '../../shared/components/TransitionLink';
import type { TransitionKind } from '../../app/pageTransition';
import { glideTo } from '../../app/scrollToSection';
import { JavaEditor } from './JavaEditor';
import { TaskDescription } from './TaskDescription';
import { withCodeMethod } from './codeMethod';
import { WorkspaceFiles } from './WorkspaceFiles';
import { fileRoleTags } from '../lobby/javaFileImport';
import { PanelRail } from './PanelRail';
import { IntellijIcon } from './IntellijIcon';
import { Yielding } from './Yielding';
import { IdeTooltips } from './IdeTooltips';
import { foldPanel } from './panelFold';
import { SubjectSwap } from './SubjectSwap';
import { WorkspacePanels } from './WorkspacePanels';
import { descriptionPanelWidth } from './documentLayout';
import { treeWidthLimits, useWorkspaceLayout } from './workspaceLayout';
import { RootMark } from '../../app/RootMark';
import { closeGently, openAsking } from '../../shared/closeGently';
import '../../shared/components/asks.css';
import { usePhone } from '../../shared/usePhone';
import { PhoneViews, TurnHint } from './PhoneViews';
import { phoneViews, useKeyboardRoom, type PhoneView } from './phoneLayout';
import { noPublicTests } from './workspaceNotes';
import './workspace.css';

type File = {
  path: string;
  role: 'EDITABLE' | 'READ_ONLY';
  content: string;
};

type Props = {
  title: string;
  description: string;
  files: readonly File[];
  onEdit: (path: string, content: string) => void;
  exit: {
    /** The last changes are not on the server yet: the question before leaving says so. */
    unsaved?: boolean;
    to: string;
    label: string;
    confirm?: boolean;
    beforeLeave?: () => void;
    state?: unknown;
    /** The sort of page change, and what fetches the page before the click (TransitionLink). */
    transition?: TransitionKind;
    ahead?: () => Promise<unknown>;
  };
  runningLabel?: string;
  running?: boolean;
  onRun?: () => void;
  /** What Run does, as its tooltip (the button itself says Run). */
  runLabel?: string;
  submission?: {
    pending: boolean;
    error: string;
    /** The question is asked anew: what went wrong the last time is not said again. */
    clear?: () => void;
    confirm: () => void;
  };
  /** What the Run panel shows; it opens with the first Run, like a tool window in IntelliJ. */
  results: ReactNode;
  /** The run's result in one line beside the Run toolbar, like IntelliJ's test status line. */
  runStatus?: ReactNode;
  /**
   * The panel only shows a result made elsewhere (the host's review of a graded
   * solution): it stays open, named after it, with nothing to run, stop, close or clear.
   */
  resultsFixed?: {
    title: string;
    /** Shown from the start, not behind its button. */ open?: boolean;
  };
  /** The result's icon alone, for the small button the hidden panel leaves. */
  resultsMark?: ReactNode;
  /** The name of the run in the Run panel's tab. */
  resultsTitle?: string;
  /** The first, highlighted line of the Run console, like the command line in IntelliJ. */
  runCommand?: string;
  /** Stops waiting for the run on its way (the Run panel's stop button). */
  onStop?: () => void;
  /** A line over the code, e.g. that the task has no public tests. */
  notice?: ReactNode;
  seconds?: number | null;
  ended?: boolean;
  /** What happens with the code once the session has ended. */
  endedNote?: string;
  hostPreview?: boolean;
  draftMessage?: string;
  draftTone?: 'saved' | 'saving' | 'problem';
  /**
   * A submitted solution opened by the host: every file is read-only, the top says whose it is
   * (their pill, with the verdict) and leads to the other solutions, and when it was handed in
   * stands by the code.
   */
  review?: { person: ReactNode; submitted: ReactNode; pager?: ReactNode };
  /**
   * What the workspace shows, e.g. one submitted solution. When it changes the
   * workspace stays (the description, its scroll, the open files, the panels):
   * the Run panel starts over, and only the code and the header ease into the
   * new content (SubjectSwap).
   */
  subjectKey?: string | number;
  /**
   * The task creator's look at what the participant gets (ParticipantPreview): the same page as a
   * window in another one, with the code only to read.
   */
  preview?: boolean;
};

const runPanelHeight = { initial: 240, min: 120, keyStep: 24 };

/**
 * In a read-only look at a solution nothing is edited: the participant's file is their solution
 * (without the pencil, which would promise editing and cut the file's name).
 */
const solutionRoleTags = {
  ...fileRoleTags,
  EDITABLE: { label: 'rozwiązanie' },
};

export function TaskWorkspace({
  title,
  description,
  files,
  onEdit,
  exit,
  runningLabel = '',
  running = false,
  onRun,
  runLabel = 'Uruchom testy publiczne',
  submission,
  results,
  runStatus,
  resultsFixed,
  resultsMark,
  resultsTitle = 'Testy publiczne',
  runCommand,
  onStop,
  notice,
  seconds,
  ended,
  endedNote,
  hostPreview,
  draftMessage,
  draftTone,
  review,
  subjectKey,
  preview = false,
}: Props) {
  const instanceId = useId();
  const page = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  /** The phone's screen (PhoneViews): the participant reads the task first, the host the solution. */
  const [view, setView] = useState<PhoneView>(review ? 'code' : 'brief');
  /** From which side the picked one comes in; nothing moves before the first pick. */
  const [cameFrom, setCameFrom] = useState<'left' | 'right'>();
  const look = (next: PhoneView) => {
    if (next === view) return;
    setCameFrom(
      phoneViews.indexOf(next) > phoneViews.indexOf(view) ? 'right' : 'left',
    );
    setView(next);
  };
  useKeyboardRoom(page, phone && !preview);
  const exitDialog = useRef<HTMLDialogElement>(null);
  const submitDialog = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const consoleView = useRef<HTMLDivElement>(null);
  const resize = useRef<{ start: number; height: number } | null>(null);
  const editing = useRef<HTMLElement>(null);
  const treeDrag = useRef<{ start: number; width: number } | null>(null);
  const [kept, setLayout] = useWorkspaceLayout(!preview);
  // On a phone nothing is folded: what is not needed is a tap away.
  const layout = phone
    ? { ...kept, briefCollapsed: false, treeCollapsed: false }
    : kept;
  const [shownSubject, setShownSubject] = useState(subjectKey);
  /*
   * Hiding and showing is one motion everywhere (panelFold): „−” hides, an arrow opens to its side,
   * and what is hidden leaves a handle behind.
   */
  const tree = useRef<HTMLDivElement>(null);
  const runSection = useRef<HTMLElement>(null);
  const runSeat = useRef<HTMLDivElement>(null);
  const seeing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(seeing.current), []);
  function fold(kind: 'brief' | 'tree' | 'run', apply: () => void) {
    const card = phone ? null : main.current;
    const grid =
      kind === 'brief'
        ? card?.parentElement
        : kind === 'tree'
          ? editing.current
          : card;
    if (!card || !grid) {
      apply();
      return;
    }
    foldPanel({
      grid,
      box: () =>
        kind === 'brief'
          ? grid.querySelector<HTMLElement>('.workspace-brief')
          : kind === 'tree'
            ? tree.current
            : runSection.current,
      seat: kind === 'run' ? () => runSeat.current : undefined,
      code: card.querySelector<HTMLElement>('.workspace-editor'),
      // The small button under the project stands up when the project is hidden.
      reshaped:
        kind === 'tree'
          ? () => runSeat.current?.querySelector('button') ?? null
          : undefined,
      swaps:
        kind === 'brief'
          ? () => [
              ...card.querySelectorAll<HTMLElement>('.workspace-code-title'),
            ]
          : undefined,
      apply,
    });
  }
  const [tabs, setTabs] = useState<{ paths: string[]; selected?: string }>(
    () => {
      const first = files.find((file) => file.role === 'EDITABLE') ?? files[0];
      return first
        ? { paths: [first.path], selected: first.path }
        : { paths: [] };
    },
  );
  // Open, or hidden to a small button under the project (the host's grade starts there); Run is
  // closed, with nothing left of it, until a run.
  const [runState, setRunState] = useState<'open' | 'hidden' | 'closed'>(
    !resultsFixed ? 'closed' : resultsFixed.open ? 'open' : 'hidden',
  );
  const runPanel = runState === 'open' || (phone && !!resultsFixed);
  // Once there, the panel stays under its folds.
  const [runKept, setRunKept] = useState(!!resultsFixed);
  const runHidden = runState === 'hidden' && !phone;
  const runTitle = resultsFixed?.title ?? 'Run';
  const showRun = () =>
    fold('run', () => {
      setRunState('open');
      setRunKept(true);
    });
  const hideRun = () => fold('run', () => setRunState('hidden'));
  const [runHeight, setRunHeight] = useState(runPanelHeight.initial);
  const [wrap, setWrap] = useState(true);
  const [cleared, setCleared] = useState(false);
  // Failed tests and errors in the console (data-problem), stepped through with ↑ and ↓.
  const [problemCount, setProblemCount] = useState(0);
  const [problemTold, setProblemTold] = useState('');
  const [menu, setMenu] = useState<{
    x: number;
    y: number;
    opener: HTMLElement;
  }>();
  if (subjectKey !== shownSubject) {
    // Another solution in the same workspace: its Run panel starts over (a fixed one stays
    // as the host left it, open or hidden).
    setShownSubject(subjectKey);
    if (!resultsFixed) {
      setRunState('closed');
      setRunKept(false);
    }
    setCleared(false);
    setMenu(undefined);
  }
  const readOnly = !!review || !!ended;
  // The method named as in the task creator's preview, read once per task from the files as
  // they came (not again at every key, and not lost when the participant adds a helper).
  const readDescription = () => {
    // Under review the files are the participant's: a helper of theirs is not the task's method.
    const text = review ? description : withCodeMethod(description, files);
    return { from: description, text, width: descriptionPanelWidth(text) };
  };
  const [shownDescription, setShownDescription] = useState(readDescription);
  if (shownDescription.from !== description)
    setShownDescription(readDescription());
  const filesByPath = new Map(files.map((file) => [file.path, file]));
  // A phone has no tree of files beside the code: they are all open, the ones to be written in first.
  const openPaths = phone
    ? [
        ...files.filter(({ role }) => role === 'EDITABLE'),
        ...files.filter(({ role }) => role !== 'EDITABLE'),
      ].map(({ path }) => path)
    : tabs.paths;
  const openFiles = openPaths
    .map((path) => filesByPath.get(path))
    .filter((file) => file !== undefined);
  const selected = openFiles.find((file) => file.path === tabs.selected);

  // The time is up: there is nothing left to ask, and what happens with the code stands behind the
  // question (the pill at the top).
  const sending = !!submission?.pending;
  useEffect(() => {
    if (!ended || sending) return;
    const asking = [submitDialog.current, exitDialog.current].filter(
      (dialog) => dialog?.open,
    );
    if (!asking.length) return;
    for (const dialog of asking) void closeGently(dialog);
    document
      .querySelector<HTMLElement>('.workspace-ide .workspace-back-pill')
      ?.focus({ preventScroll: true });
  }, [ended, sending]);

  useEffect(() => {
    const view = consoleView.current;
    if (!runPanel || !view) return;
    const count = () => {
      const found = view.querySelectorAll('[data-problem]').length;
      setProblemCount(found);
      // A new run starts anew: the problem picked in the one before is not said again.
      if (!found) setProblemTold('');
    };
    const watch = new MutationObserver(count);
    watch.observe(view, { childList: true, subtree: true });
    queueMicrotask(count);
    return () => watch.disconnect();
  }, [runPanel]);

  /** Like IntelliJ's Previous / Next Occurrence: the next failed test or error, round. */
  function goToProblem(step: 1 | -1) {
    const lines = [
      ...(consoleView.current?.querySelectorAll<HTMLElement>(
        '[data-problem]',
      ) ?? []),
    ];
    if (lines.length === 0) return;
    const at = lines.findIndex((line) => line.hasAttribute('data-current'));
    const next =
      at < 0
        ? step > 0
          ? 0
          : lines.length - 1
        : (at + step + lines.length) % lines.length;
    lines[at]?.removeAttribute('data-current');
    lines[next].setAttribute('data-current', '');
    lines[next].scrollIntoView?.({ block: 'nearest' });
    const parts = [...lines[next].children].map((part) => part.textContent);
    setProblemTold(
      `Problem ${next + 1} z ${lines.length}: ${parts.filter(Boolean).join(', ') || lines[next].textContent}`,
    );
  }

  /** The tree's width kept between 8 rem and half of the code card (at most 25 rem). */
  function treeWidth(value: number) {
    const card = editing.current?.getBoundingClientRect().width ?? 0;
    const max = Math.min(
      treeWidthLimits.max,
      card ? card / 2 : treeWidthLimits.max,
    );
    return Math.round(Math.min(max, Math.max(treeWidthLimits.min, value)));
  }
  function currentTreeWidth() {
    return (
      document
        .getElementById('workspace-project-panel')
        ?.getBoundingClientRect().width ?? treeWidthLimits.min
    );
  }
  const editorPanelId = `${instanceId}-editor`;
  const briefTitleId = `${instanceId}-brief`;
  const runTitleId = `${instanceId}-run`;
  const tabId = (path: string) => `${instanceId}-${encodeURIComponent(path)}`;
  const urgent = submission && !ended && seconds != null && seconds <= 30;
  const warning = submission && !ended && seconds != null && seconds <= 300;
  const clock = ended
    ? 'Koniec sesji'
    : submission && seconds != null
      ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
      : null;
  /*
   * What the end of the time means for the code takes the title's place in the pill: no new line
   * pushes the code down while someone types. A screen reader hears the moment too, which the
   * clock beside shows.
   */
  const note = ended
    ? endedNote && { moment: 'Sesja zakończona.', text: endedNote }
    : urgent
      ? {
          moment: 'Zostało 30 sekund lub mniej.',
          text: 'Możesz jeszcze oddać rozwiązanie.',
        }
      : warning
        ? {
            moment: 'Zostało 5 minut lub mniej.',
            text: 'Po czasie oddamy zapisaną wersję kodu.',
          }
        : null;
  const canRun = !!onRun && !ended && !submission?.pending;
  const locked = readOnly || selected?.role === 'READ_ONLY';

  /** Where the page itself scrolls (a phone, a low window), the panel is brought into sight. */
  function seeRun() {
    const section = runSection.current;
    if (!section || phone) return;
    const { top, bottom } = section.getBoundingClientRect();
    const below = bottom + 12 - window.innerHeight;
    if (below > 0) glideTo(window.scrollY + Math.min(below, top - 12));
  }

  function run() {
    if (!onRun || running) return;
    if (!runPanel) showRun();
    if (phone) look('run');
    setCleared(false);
    onRun();
    // Once it has unfolded and has its place.
    clearTimeout(seeing.current);
    seeing.current = setTimeout(seeRun, runPanel ? 0 : 400);
  }

  /** The button is locked with it: the keyboard goes on from the console, within the panel. */
  function stop() {
    onStop?.();
    consoleView.current?.focus({ preventScroll: true });
  }

  function setPanelHeight(height: number) {
    const column = main.current?.getBoundingClientRect().height ?? 0;
    const max = Math.max(runPanelHeight.min, column - 180);
    setRunHeight(
      Math.round(Math.min(max, Math.max(runPanelHeight.min, height))),
    );
  }

  function openFile(path: string) {
    setTabs(({ paths }) => ({
      paths: paths.includes(path) ? paths : [...paths, path],
      selected: path,
    }));
  }

  function closeFile(path: string) {
    const index = tabs.paths.indexOf(path);
    const paths = tabs.paths.filter((openPath) => openPath !== path);
    const selected =
      tabs.selected === path
        ? (paths[index] ?? paths[index - 1])
        : tabs.selected;
    setTabs({ paths, selected });
    if (selected) document.getElementById(tabId(selected))?.focus();
    else focusInTree(path);
  }

  /** No file is open any more: on to the tree, where the next one is chosen. */
  function focusInTree(path: string) {
    const row = Array.from(
      tree.current?.querySelectorAll<HTMLElement>('[data-file-id]') ?? [],
    ).find(({ dataset }) => dataset.fileId === path);
    if (!layout.treeCollapsed) row?.focus();
    if (row && document.activeElement === row) return;
    // The tree is folded, or the row's directory.
    tree.current
      ?.querySelector<HTMLElement>(
        layout.treeCollapsed ? '.workspace-tree-rail' : 'summary',
      )
      ?.focus();
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = openPaths.length - 1;
    const adjacent: Record<string, number> = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    if (event.key === 'Delete') {
      event.preventDefault();
      if (!phone) closeFile(openPaths[index]);
    } else if (Object.hasOwn(adjacent, event.key)) {
      event.preventDefault();
      const path = openPaths[adjacent[event.key]];
      openFile(path);
      document.getElementById(tabId(path))?.focus();
    }
  }

  const exitAction =
    exit.confirm && !ended ? (
      <button
        type="button"
        className="workspace-back-pill"
        aria-haspopup="dialog"
        onClick={() => {
          // What the page gone back to needs: on its way while the question is read.
          void exit.ahead?.().catch(() => undefined);
          openAsking(exitDialog.current);
        }}
      >
        <Icon name="arrowLeft" /> <span>{exit.label}</span>
      </button>
    ) : (
      <TransitionLink
        className="workspace-back-pill"
        to={exit.to}
        state={exit.state}
        transition={exit.transition}
        ahead={exit.ahead}
        onClick={exit.beforeLeave}
      >
        <Icon name="arrowLeft" /> <span>{exit.label}</span>
      </TransitionLink>
    );

  return (
    <div
      ref={page}
      className="workspace-ide"
      data-view={phone ? view : undefined}
      data-came={phone ? cameFrom : undefined}
      data-review={review ? true : undefined}
      data-preview={preview || undefined}
      data-deadline={
        ended ? 'ended' : urgent ? 'urgent' : warning ? 'soon' : undefined
      }
      onKeyDownCapture={(event) => {
        // Shift+Escape hides the Run panel, as it hides a tool window in IntelliJ.
        if (runPanel && !phone && event.shiftKey && event.key === 'Escape') {
          event.preventDefault();
          hideRun();
          return;
        }
        if (
          onRun &&
          !ended &&
          (event.ctrlKey || event.metaKey) &&
          event.key === 'Enter' &&
          // With Shift or Alt it is the code's: „Complete Statement”, a new line above.
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          event.stopPropagation();
          if (
            !running &&
            !event.repeat &&
            !exitDialog.current?.open &&
            !submitDialog.current?.open &&
            !submission?.pending
          )
            run();
        }
      }}
    >
      {/*
       * The top is three things on the page itself, the same for both: the way back, what matters
       * most here (the time left, or whose solution it is and how it went), the way on. What
       * concerns the code (its saving, Run, its role) stands by the code.
       */}
      <header className="workspace-toolbar">
        {exitAction}
        {review ? (
          review.person
        ) : (
          <div className="workspace-identity">
            <span className="workspace-identity-mark" aria-hidden="true">
              <Icon name={clock ? 'clock' : 'code'} />
            </span>
            {clock && (
              <span
                className="workspace-timer"
                role="timer"
                aria-label="Czas do końca sesji"
              >
                {clock}
              </span>
            )}
            <h1
              className={note ? 'sr-only' : undefined}
              // The page around the preview has its own.
              role={preview ? 'presentation' : undefined}
            >
              {title}
            </h1>
            {/* Always there, so a screen reader hears it when words come into it. */}
            <span className="workspace-deadline-note" role="status">
              {note && (
                <>
                  <span className="sr-only">{note.moment} </span>
                  {note.text}
                </>
              )}
            </span>
            {hostPreview && (
              <span className="workspace-badge">Podgląd prowadzącego</span>
            )}
          </div>
        )}
        {review
          ? review.pager
          : submission && (
              <Button
                className="workspace-submit"
                aria-haspopup="dialog"
                disabled={ended || submission.pending}
                onClick={() => {
                  submission.clear?.();
                  openAsking(submitDialog.current);
                }}
              >
                <span className="header-label">
                  <Icon name="send" /> Oddaj rozwiązanie
                </span>
              </Button>
            )}
        {phone && (
          <PhoneViews
            view={view}
            onPick={look}
            names={{
              brief: 'Treść',
              code: 'Kod',
              run: (
                <>
                  {resultsFixed?.title ?? 'Wynik'}
                  {running ? (
                    <IntellijIcon name="progress" />
                  ) : (
                    !cleared && resultsMark
                  )}
                </>
              ),
            }}
          />
        )}
      </header>
      {/* (In the preview nothing opens them, and it stands inside the wizard's own form.) */}
      {exit.confirm && !preview && (
        <dialog
          ref={exitDialog}
          className="workspace-exit-dialog asks"
          onCancel={(event) => {
            event.preventDefault();
            void closeGently(exitDialog.current);
          }}
          aria-labelledby={`${instanceId}-exit`}
        >
          <h2 id={`${instanceId}-exit`}>Wyjść do lobby?</h2>
          <p>
            {exit.unsaved
              ? 'Ostatnie zmiany nie są jeszcze zapisane na serwerze. Zostań, aż zobaczysz „Kod zapisany”: po końcu sesji oddamy ostatnią zapisaną wersję.'
              : 'Kod zostaje zapisany, więc możesz tu wrócić, dopóki trwa sesja.'}
          </p>
          <div className="workspace-dialog-actions">
            <Button
              variant="secondary"
              onClick={() => void closeGently(exitDialog.current)}
            >
              Zostań w edytorze
            </Button>
            <TransitionLink
              className="codelobby-button button--primary"
              to={exit.to}
              state={exit.state}
              // No waiting here: the lobby was asked for as this question opened, and a link that
              // left only after a wait would leave under someone who went back to their code.
              onClick={exit.beforeLeave}
            >
              Wyjdź do lobby
            </TransitionLink>
          </div>
        </dialog>
      )}
      {submission && !preview && (
        <dialog
          ref={submitDialog}
          className="workspace-exit-dialog workspace-submit-dialog asks"
          aria-labelledby={`${instanceId}-submit`}
          aria-describedby={`${instanceId}-submit-description`}
          onCancel={(event) => {
            event.preventDefault();
            if (!submission.pending) void closeGently(submitDialog.current);
          }}
        >
          <h2 id={`${instanceId}-submit`}>Oddać rozwiązanie?</h2>
          <p id={`${instanceId}-submit-description`}>
            Możesz oddać to zadanie tylko raz. Kod zobaczy prowadzący, a zadanie
            zostanie zablokowane.
          </p>
          {submission.error && (
            <Alert title={submission.error} variant="error" announce />
          )}
          <div className="workspace-dialog-actions">
            <Button
              variant="secondary"
              disabled={submission.pending}
              onClick={() => void closeGently(submitDialog.current)}
            >
              Wróć do edytora
            </Button>
            <Button
              onClick={submission.confirm}
              loading={submission.pending}
              disabled={ended}
              loadingLabel="Oddawanie…"
            >
              Oddaj rozwiązanie
            </Button>
          </div>
        </dialog>
      )}
      <WorkspacePanels
        collapsed={layout.briefCollapsed}
        bestWidth={shownDescription.width}
        task={shownDescription.from}
        brief={
          <section
            className="workspace-brief"
            id="workspace-brief-panel"
            tabIndex={-1}
            data-collapsed={layout.briefCollapsed || undefined}
            aria-labelledby={layout.briefCollapsed ? undefined : briefTitleId}
            aria-label={layout.briefCollapsed ? 'Treść zadania' : undefined}
          >
            {/*
             * Ukryta treść zostaje ułożona w tle (niewidoczna, poza czytnikiem i
             * klawiaturą), więc pokazanie jej niczego nie przelicza.
             */}
            <div
              className="workspace-brief-open"
              data-fold=""
              hidden={layout.briefCollapsed}
            >
              <div className="workspace-brief-header">
                {/* As the participant preview in the task creator: one card. */}
                <h2 id={briefTitleId} className="workspace-brief-tab">
                  <Icon name="file" /> Treść zadania
                </h2>
                <button
                  type="button"
                  className="workspace-panel-toggle"
                  data-fold-toggle=""
                  aria-expanded="true"
                  aria-controls={`${briefTitleId}-body`}
                  aria-label="Ukryj treść zadania"
                  data-tip="Ukryj treść zadania"
                  onClick={() =>
                    fold('brief', () => setLayout({ briefCollapsed: true }))
                  }
                >
                  <Icon name="minus" />
                </button>
              </div>
              {/* The task's text is not to be selected or copied out, by anyone. */}
              <div
                className="workspace-brief-body"
                id={`${briefTitleId}-body`}
                onCopy={(event) => event.preventDefault()}
              >
                <p className="workspace-brief-title">{title}</p>
                {preview && !shownDescription.text ? (
                  <p className="workspace-brief-empty">
                    Zacznij pisać, aby zobaczyć opis zadania.
                  </p>
                ) : (
                  <TaskDescription
                    description={shownDescription.text}
                    variant="document"
                  />
                )}
              </div>
            </div>
            <PanelRail
              name="Treść zadania"
              label="Pokaż treść zadania"
              tip="Pokaż treść zadania"
              controls={`${briefTitleId}-body`}
              hidden={!layout.briefCollapsed}
              onShow={() =>
                fold('brief', () => setLayout({ briefCollapsed: false }))
              }
            />
          </section>
        }
        editor={
          <div
            ref={main}
            className="workspace-main"
            data-run={runPanel || undefined}
            data-run-hidden={runHidden || undefined}
            style={
              { '--workspace-run-height': `${runHeight}px` } as CSSProperties
            }
          >
            <section
              ref={editing}
              className="workspace-editing"
              aria-label={review ? 'Kod rozwiązania' : 'Edytor zadania'}
              data-tree-collapsed={layout.treeCollapsed || undefined}
              style={
                layout.treeWidth && !layout.treeCollapsed
                  ? ({
                      // Set in a wide window, it still leaves half of a narrower one to the code.
                      '--workspace-tree-width': `min(${layout.treeWidth}px, 50%)`,
                    } as CSSProperties)
                  : undefined
              }
            >
              {!phone && (
                <div ref={tree} className="workspace-tree-slot">
                  <div
                    className="workspace-tree-open"
                    data-fold=""
                    hidden={layout.treeCollapsed}
                  >
                    <WorkspaceFiles
                      id="workspace-project-panel"
                      className="workspace-source-tree"
                      files={files.map(({ path, role }) => ({
                        id: path,
                        path,
                        role,
                      }))}
                      roleTags={readOnly ? solutionRoleTags : fileRoleTags}
                      tips={false}
                      selected={tabs.selected}
                      open={openFile}
                      action={
                        <button
                          type="button"
                          className="workspace-panel-toggle"
                          data-fold-toggle=""
                          aria-expanded="true"
                          aria-controls="workspace-project-panel"
                          aria-label="Ukryj panel Projekt"
                          data-tip="Ukryj projekt"
                          onClick={() =>
                            fold('tree', () =>
                              setLayout({ treeCollapsed: true }),
                            )
                          }
                        >
                          <Icon name="minus" />
                        </button>
                      }
                    />
                  </div>
                  <PanelRail
                    name="Projekt"
                    label="Pokaż panel Projekt"
                    tip="Pokaż projekt"
                    controls="workspace-project-panel"
                    className="workspace-tree-rail"
                    hidden={!layout.treeCollapsed}
                    onShow={() =>
                      fold('tree', () => setLayout({ treeCollapsed: false }))
                    }
                  />
                </div>
              )}
              {!phone && !layout.treeCollapsed && (
                <>
                  {/* Suwak na prawej krawędzi projektu: przeciąganie, strzałki, dwuklik wraca. */}
                  <div
                    className="workspace-tree-resize"
                    role="separator"
                    tabIndex={0}
                    aria-label="Szerokość panelu Projekt"
                    aria-orientation="vertical"
                    aria-controls="workspace-project-panel"
                    aria-valuemin={treeWidthLimits.min}
                    aria-valuemax={treeWidthLimits.max}
                    aria-valuenow={Math.round(
                      layout.treeWidth ?? treeWidthLimits.min,
                    )}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      treeDrag.current = {
                        start: event.clientX,
                        width: currentTreeWidth(),
                      };
                      event.currentTarget.setPointerCapture(event.pointerId);
                      event.currentTarget.focus({ preventScroll: true });
                    }}
                    onPointerMove={(event) => {
                      const active = treeDrag.current;
                      if (!active) return;
                      setLayout({
                        treeWidth: treeWidth(
                          active.width + event.clientX - active.start,
                        ),
                      });
                    }}
                    onLostPointerCapture={() => {
                      treeDrag.current = null;
                    }}
                    onDoubleClick={() => setLayout({ treeWidth: null })}
                    onKeyDown={(event) => {
                      const width = currentTreeWidth();
                      const targets: Record<string, number> = {
                        ArrowRight: width + 16,
                        ArrowLeft: width - 16,
                        Home: treeWidthLimits.min,
                        End: treeWidthLimits.max,
                      };
                      if (Object.hasOwn(targets, event.key)) {
                        event.preventDefault();
                        setLayout({ treeWidth: treeWidth(targets[event.key]) });
                      }
                    }}
                  />
                </>
              )}
              {runKept && !phone && (
                /* The hidden panel under the project: its name, its result, the arrow back. */
                <div
                  ref={runSeat}
                  className="workspace-run-tucked"
                  data-ide-tips=""
                  hidden={!runHidden}
                >
                  <button
                    type="button"
                    data-fold-toggle=""
                    aria-expanded="false"
                    aria-label={`Pokaż panel ${runTitle}`}
                    data-tip={resultsFixed ? 'Pokaż ocenę' : 'Pokaż Run'}
                    onClick={showRun}
                  >
                    <span>{runTitle}</span>
                    {running ? (
                      <IntellijIcon name="progress" />
                    ) : (
                      !cleared && resultsMark
                    )}
                    <IntellijIcon name="chevronUp" />
                  </button>
                </div>
              )}
              <div className="workspace-source">
                <div className="workspace-tabs-bar">
                  <div
                    className="workspace-tabs"
                    role="tablist"
                    aria-label="Otwarte pliki"
                  >
                    {openFiles.map((file, index) => (
                      <div
                        className="workspace-tab"
                        key={file.path}
                        role="presentation"
                        data-active={file.path === tabs.selected}
                      >
                        <button
                          type="button"
                          role="tab"
                          id={tabId(file.path)}
                          aria-controls={editorPanelId}
                          aria-selected={file.path === tabs.selected}
                          tabIndex={file.path === tabs.selected ? 0 : -1}
                          onClick={() => openFile(file.path)}
                          onKeyDown={(event) => onTabKey(event, index)}
                        >
                          <Icon
                            name={
                              readOnly || file.role === 'READ_ONLY'
                                ? 'lock'
                                : 'code'
                            }
                          />
                          <span className="workspace-tab-name">
                            {file.path.split('/').at(-1)}
                          </span>
                        </button>
                        {!phone && (
                          <button
                            type="button"
                            className="workspace-tab-close"
                            aria-label={`Zamknij ${file.path}`}
                            onClick={() => closeFile(file.path)}
                          >
                            <Icon name="close" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {/* How the code stands, and what is done with it: by the code, for both. */}
                  <div className="workspace-code-side">
                    {/* The task's title stands in the description; hidden with it, it is told here. */}
                    {review && layout.briefCollapsed && (
                      <span className="workspace-code-title">{title}</span>
                    )}
                    {review?.submitted}
                    {draftMessage && (
                      <span className="workspace-draft" data-tone={draftTone}>
                        <Yielding>{draftMessage}</Yielding>
                      </span>
                    )}
                    {/* Read out only when the code does not save: the rest changes at every pause. */}
                    <span className="sr-only" role="status">
                      {draftTone === 'problem' ? draftMessage : ''}
                    </span>
                    {/* A file that can be edited says so in the tree; here only what stops typing. */}
                    {selected && locked && (
                      <span className="workspace-path-role">
                        <Icon name="lock" />
                        <Yielding>Tylko do odczytu</Yielding>
                      </span>
                    )}
                    {onRun && (
                      <Button
                        className="workspace-run-button"
                        onClick={run}
                        disabled={!canRun}
                        // Not locked for good while it runs: a locked button loses the focus.
                        aria-disabled={running || undefined}
                        // The spinner stands in for the arrow: the button keeps its width.
                        data-running={running || undefined}
                        aria-label={running ? runningLabel : undefined}
                        title={`${runLabel} (Ctrl+Enter)`}
                        aria-keyshortcuts="Control+Enter Meta+Enter"
                      >
                        {running ? (
                          <span className="spinner" aria-hidden="true" />
                        ) : (
                          <Icon name="play" />
                        )}
                        <Yielding>Run</Yielding>
                      </Button>
                    )}
                  </div>
                </div>
                {notice && <div className="workspace-notice">{notice}</div>}
                {!selected && (
                  <p className="workspace-no-file">
                    {preview && files.length === 0
                      ? 'Tu uczestnik zobaczy kod z kroku „Pliki projektu”.'
                      : 'Wybierz plik w drzewie projektu.'}
                  </p>
                )}
                <div
                  role="tabpanel"
                  id={editorPanelId}
                  aria-labelledby={selected ? tabId(selected.path) : undefined}
                  hidden={!selected}
                >
                  <JavaEditor
                    file={
                      selected && (readOnly || preview)
                        ? { ...selected, role: 'READ_ONLY' }
                        : selected
                    }
                    files={files}
                    onChange={onEdit}
                    follow={!!review || preview}
                    offline={preview}
                    // A task opened to be solved: the caret waits in the code.
                    focusOnOpen={!readOnly && !preview}
                    keys={phone && !locked && !preview}
                  />
                </div>
                {phone && view === 'code' && !preview && (
                  <TurnHint code={selected?.content} />
                )}
              </div>
            </section>
            {phone && !runKept && (
              <section className="workspace-run workspace-run-none">
                <p>
                  {onRun
                    ? 'Tu zobaczysz wynik testów publicznych.'
                    : noPublicTests}
                </p>
                {onRun && (
                  <Button onClick={run} disabled={!canRun}>
                    <Icon name="play" /> Uruchom testy
                  </Button>
                )}
              </section>
            )}
            {runKept && (
              // One header, open or hidden (on a phone it stays as the handle): what is under it folds.
              <section
                ref={runSection}
                className="workspace-run"
                data-fixed={!!resultsFixed || undefined}
                aria-labelledby={runTitleId}
                data-ide-tips=""
                hidden={runState === 'closed' && !phone}
              >
                <div
                  className="workspace-run-resize"
                  role="separator"
                  tabIndex={0}
                  hidden={!runPanel}
                  aria-label={`Wysokość panelu ${runTitle}`}
                  aria-orientation="horizontal"
                  aria-valuenow={runHeight}
                  aria-valuemin={runPanelHeight.min}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    resize.current = {
                      start: event.clientY,
                      // As it is, maybe lower than set (a window made smaller since).
                      height: Math.round(
                        runSection.current?.getBoundingClientRect().height ||
                          runHeight,
                      ),
                    };
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }}
                  onPointerMove={(event) => {
                    const active = resize.current;
                    if (!active) return;
                    setPanelHeight(
                      active.height + active.start - event.clientY,
                    );
                  }}
                  onLostPointerCapture={() => {
                    resize.current = null;
                  }}
                  onDoubleClick={() => setRunHeight(runPanelHeight.initial)}
                  onKeyDown={(event) => {
                    const step = runPanelHeight.keyStep;
                    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                      event.preventDefault();
                      setPanelHeight(
                        runHeight + (event.key === 'ArrowUp' ? step : -step),
                      );
                    }
                  }}
                />
                <div className="workspace-run-header" data-fold-header="">
                  <h2 id={runTitleId}>{runTitle}</h2>
                  {!resultsFixed && (
                    <div
                      className="workspace-run-tab"
                      data-live={running || undefined}
                      data-fold-fade=""
                    >
                      <IntellijIcon name="junit" />
                      <span>{resultsTitle}</span>
                      <button
                        type="button"
                        aria-label="Zamknij panel Run"
                        data-tip="Zamknij"
                        onClick={() => {
                          // As in IntelliJ: a run whose tab is closed is over.
                          if (running) onStop?.();
                          fold('run', () => setRunState('closed'));
                          setCleared(true);
                          main.current
                            ?.querySelector<HTMLElement>(
                              '.workspace-run-button',
                            )
                            ?.focus({ preventScroll: true });
                        }}
                      >
                        <IntellijIcon name="closeSmall" />
                      </button>
                    </div>
                  )}
                  {/* The result stands in the grade's header, open or not; Run has it by its tools. */}
                  {(resultsFixed || !runPanel) && (
                    <div
                      className="workspace-run-result"
                      data-phone={!resultsFixed || undefined}
                      data-fold-fade=""
                    >
                      {!cleared && !running && runStatus}
                    </div>
                  )}
                  <div className="workspace-run-window" data-fold-fade="">
                    {!resultsFixed && (
                      <button
                        type="button"
                        className="workspace-run-icon workspace-run-options"
                        aria-label="Opcje panelu Run"
                        data-tip="Opcje"
                        aria-haspopup="menu"
                        aria-expanded={!!menu}
                        onClick={(event) => {
                          if (menu) {
                            setMenu(undefined);
                            return;
                          }
                          const box =
                            event.currentTarget.getBoundingClientRect();
                          setMenu({
                            x: box.right - 200,
                            y: box.bottom + 4,
                            opener: event.currentTarget,
                          });
                        }}
                      >
                        <IntellijIcon name="moreVertical" />
                      </button>
                    )}
                    {/* One button in one place: „−” when the panel is open, the arrow up when it is not. */}
                    <button
                      type="button"
                      className="workspace-run-icon workspace-run-hide"
                      data-fold-toggle=""
                      aria-expanded={runPanel}
                      aria-label={`${runPanel ? 'Ukryj' : 'Przywróć'} panel ${runTitle}`}
                      data-tip={runPanel ? 'Ukryj' : 'Rozwiń'}
                      data-shortcut={runPanel ? 'Shift+Esc' : undefined}
                      onClick={runPanel ? hideRun : showRun}
                    >
                      <IntellijIcon name="hide" />
                      {!runPanel && <IntellijIcon name="chevronUp" />}
                    </button>
                  </div>
                </div>
                <div
                  className="workspace-run-content"
                  data-fold=""
                  hidden={!runPanel}
                >
                  {!resultsFixed && (
                    <div className="workspace-run-toolbar" role="toolbar">
                      <button
                        type="button"
                        className="workspace-run-icon workspace-run-again"
                        aria-label="Uruchom ponownie"
                        data-tip={`Uruchom ponownie „${resultsTitle}”`}
                        data-shortcut="Ctrl+Enter"
                        disabled={!canRun}
                        aria-disabled={running || undefined}
                        onClick={run}
                      >
                        <IntellijIcon name="rerun" />
                      </button>
                      <button
                        type="button"
                        className="workspace-run-icon workspace-run-stop"
                        aria-label="Zatrzymaj"
                        data-tip="Zatrzymaj"
                        disabled={!running || !onStop}
                        onClick={stop}
                      >
                        <IntellijIcon name="stop" />
                      </button>
                      {(running || (runStatus && !cleared)) && (
                        <span
                          className="workspace-run-separator"
                          aria-hidden="true"
                        />
                      )}
                      {/* Always here, so a screen reader hears the result that comes into it. */}
                      <div className="workspace-run-told" role="status">
                        {running ? (
                          <p className="run-status" aria-hidden="true">
                            <IntellijIcon name="progress" />
                            <span className="run-status-total">
                              {runningLabel}
                            </span>
                          </p>
                        ) : (
                          !cleared && runStatus
                        )}
                      </div>
                    </div>
                  )}
                  <div
                    className="workspace-run-body"
                    data-plain={!!resultsFixed || undefined}
                  >
                    {!resultsFixed && (
                      <div
                        className="workspace-run-side"
                        role="toolbar"
                        aria-orientation="vertical"
                        aria-label="Konsola"
                      >
                        <button
                          type="button"
                          className="workspace-run-icon"
                          aria-label="Poprzedni problem"
                          data-tip="Poprzedni problem"
                          disabled={problemCount === 0}
                          onClick={() => goToProblem(-1)}
                        >
                          <IntellijIcon name="up" />
                        </button>
                        {/* The line gone to is only shaded: this says it. */}
                        <span className="sr-only" role="status">
                          {problemCount > 0 && problemTold}
                        </span>
                        <button
                          type="button"
                          className="workspace-run-icon"
                          aria-label="Następny problem"
                          data-tip="Następny problem"
                          disabled={problemCount === 0}
                          onClick={() => goToProblem(1)}
                        >
                          <IntellijIcon name="down" />
                        </button>
                        <button
                          type="button"
                          className="workspace-run-icon"
                          aria-label="Zawijaj wiersze"
                          data-tip="Zawijaj wiersze"
                          aria-pressed={wrap}
                          onClick={() => setWrap((value) => !value)}
                        >
                          <IntellijIcon name="softWrap" />
                        </button>
                        <button
                          type="button"
                          className="workspace-run-icon"
                          aria-label="Przewiń na koniec"
                          data-tip="Przewiń na koniec"
                          onClick={() =>
                            consoleView.current?.scrollTo({
                              top: consoleView.current.scrollHeight,
                            })
                          }
                        >
                          <IntellijIcon name="scrollDown" />
                        </button>
                        <button
                          type="button"
                          className="workspace-run-icon"
                          aria-label="Wyczyść konsolę"
                          data-tip="Wyczyść konsolę"
                          disabled={running}
                          onClick={() => setCleared(true)}
                        >
                          <IntellijIcon name="delete" />
                        </button>
                      </div>
                    )}
                    <div
                      ref={consoleView}
                      className={`workspace-results ${resultsFixed ? 'workspace-report' : 'workspace-console'}`}
                      id="workspace-results-panel"
                      data-wrap={
                        (!resultsFixed && (wrap || phone)) || undefined
                      }
                      tabIndex={-1}
                      aria-live="polite"
                    >
                      {!cleared && (
                        <>
                          {runCommand && (
                            <p className="run-command">
                              <span>{runCommand} ...</span>
                            </p>
                          )}
                          {results}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}
            <IdeTooltips />
            {menu && (
              <ContextMenu
                label="Opcje panelu Run"
                x={menu.x}
                y={menu.y}
                opener={menu.opener}
                items={[
                  {
                    id: 'wrap',
                    label: wrap ? 'Nie zawijaj wierszy' : 'Zawijaj wiersze',
                    icon: 'wrap',
                  },
                  ...(resultsFixed
                    ? []
                    : ([
                        {
                          id: 'clear',
                          label: 'Wyczyść konsolę',
                          icon: 'trash',
                          disabled: running,
                        },
                        'separator',
                        { id: 'hide', label: 'Ukryj panel', icon: 'minus' },
                      ] as const)),
                ]}
                onSelect={(id) => {
                  if (id === 'wrap') setWrap((value) => !value);
                  else if (id === 'clear') setCleared(true);
                  else if (id === 'hide') hideRun();
                }}
                onClose={(returnFocus) => {
                  if (returnFocus && menu.opener.isConnected)
                    menu.opener.focus();
                  setMenu(undefined);
                }}
              />
            )}
          </div>
        }
      />
      <SubjectSwap card={main} subject={subjectKey} code={selected?.content} />
      {!preview && <RootMark has="workspace-ide" />}
      {!preview && phone && <RootMark has="workspace-phone" />}
    </div>
  );
}
