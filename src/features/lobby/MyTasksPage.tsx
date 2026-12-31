import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { taskMorph } from '../../app/pages/profile/taskMorph';
import { LoadFailed } from '../../shared/components/LoadFailed';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { focusInView } from '../../app/scrollToSection';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import { LoadingIndicator } from '../../shared/components/LoadingIndicator';
import { editorCodeAhead } from '../workspace/editorCodeAhead';
import { whenSettled } from '../workspace/whenIdle';
import {
  createLobbyModule,
  loadCreateLobbyPage,
  loadEditTaskPage,
} from './createLobbyModule';
import { DrawnAhead } from './DrawnAhead';
import { fetchTaskAhead } from './taskAhead';
import { lobbyApi } from './lobbyApi';
import { RowsMotion } from './RowsMotion';
import { TaskMenu } from './TaskMenu';
import {
  dropTaskLists,
  forgetTaskOpened,
  noteTaskOpened,
  pageToOpen,
  peekTaskList,
  takeTaskList,
} from './taskListAhead';
import { usePageTurn, useTurnedTo, type PageTurned } from './pageTurn';
import { difficulties } from './taskDifficulty';
import { useLobbyAction, useLobbyResource } from './useLobbyRequest';
import './lobby.css';

/**
 * "Moje zadania" (in the profile, whose page gives the title). With tasks, a head as the profile's
 * other groups have (the list's name and what it is for on the left, "Utwórz zadanie" on the
 * right), then the list; with none yet, one short invitation in the list's place with the only
 * "Utwórz zadanie". Neither until the first page comes, so no button appears twice or goes away.
 */
/**
 * Gets the task form (new or edited) ready: its code, the editing page's and the code editor's
 * (fonts, Java colouring), once per page, so opening one does not stop the page for a moment.
 */
let taskFormPrepared: 'now' | 'ahead' | undefined;
function prepareTaskForm(how: 'now' | 'ahead') {
  if (taskFormPrepared === how || taskFormPrepared === 'now') return;
  taskFormPrepared = how;
  void loadCreateLobbyPage()
    .then(() => (how === 'ahead' ? editorCodeAhead() : undefined))
    .then(() =>
      Promise.all([loadEditTaskPage(), import('../workspace/warmJavaEditor')]),
    )
    .then(([, warm]) => warm.warmJavaEditor())
    .catch(() => {
      taskFormPrepared = undefined;
    });
}

/**
 * A pointer or the focus on a way to a task form: it is about to be opened. The form is got
 * ready, and a saved task's content fetched (`/profile/tasks/12`).
 */
function towardsTaskForm(target: EventTarget) {
  const link =
    target instanceof Element
      ? target.closest<HTMLAnchorElement>('a[href^="/profile/tasks/"]')
      : null;
  if (!link) return;
  prepareTaskForm('now');
  const id = /^\/profile\/tasks\/(\d+)$/.exec(
    link.getAttribute('href') ?? '',
  )?.[1];
  if (id) void fetchTaskAhead(Number(id)).catch(() => undefined);
}

export default function MyTasksPage() {
  // Back from a task: the page it was opened from.
  const [page, setPage] = useState(pageToOpen);
  useEffect(() => forgetTaskOpened(), []);
  const { turned, turn } = usePageTurn(setPage);
  // What is typed, and what the list is asked for once the typing rests.
  const [typed, setTyped] = useState('');
  const [title, setTitle] = useState('');
  const [found, setFound] = useState<{ title: string; total: number }>();
  useEffect(() => {
    const next = typed.trim();
    if (next === title) return;
    const timer = window.setTimeout(() => {
      setTitle(next);
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [typed, title]);
  /** One more reading of the list: a task was copied or deleted. */
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState('');
  /** The copy just made: the list goes to it and shows which one it is. */
  const [fresh, setFresh] = useState<number>();
  const changed = (words: string) => {
    setSaid(words);
    dropTaskLists();
    setRound((before) => before + 1);
  };
  // Asked on the page, not in the row: the row goes, and the question folds up over the list closing after it.
  const [removing, setRemoving] = useState<{ id: number; title: string }>();
  const [asking, setAsking] = useState(false);
  /** Done: the button keeps saying so until the question has folded up. */
  const [removed, setRemoved] = useState(false);
  const removal = useLobbyAction();
  async function remove(task: { id: number; title: string }) {
    if (
      !(await removal.submit((signal) => lobbyApi.deleteTask(task.id, signal)))
    )
      return;
    setRemoved(true);
    setAsking(false);
    changed(`Usunięto zadanie „${task.title}”.`);
  }
  // A few tasks are found by looking; a field for them would only be one more thing on the page.
  // Known with a list got ready ahead: the field stands in the first picture too.
  const [searches, setSearches] = useState(
    () => (peekTaskList(page)?.total ?? 0) > searchFrom,
  );
  if (!searches && !title && found && found.total > searchFrom)
    setSearches(true);
  // Ready ahead: as soon as the pointer or the focus is on „Nowe zadanie” or a task (before the
  // click), or after a while spent on the list, in a free moment (not while the page or a switch
  // moves: that work would hold their frames).
  useEffect(() => whenSettled(() => prepareTaskForm('ahead'), 2500), []);
  return (
    <section
      className="lobby-page lobby-directory profile-tasks"
      onPointerOver={(event) => towardsTaskForm(event.target)}
      onFocus={(event) => towardsTaskForm(event.target)}
    >
      {(searches || title) && (
        <>
          <TasksHead />
          <TaskSearch value={typed} onChange={setTyped} />
        </>
      )}
      <OwnedTaskList
        page={page}
        title={title}
        typed={typed.trim()}
        round={round}
        fresh={fresh}
        setPage={turn}
        turned={turned}
        onOpen={() => noteTaskOpened(page)}
        onFound={(total) => setFound({ title, total })}
        onCopied={(id, title) => {
          setFresh(id);
          // The newest stand first.
          setPage(0);
          changed(`Skopiowano zadanie „${title}”.`);
        }}
        onRemove={(task) => {
          removal.clear();
          setRemoving(task);
          setRemoved(false);
          setAsking(true);
        }}
        head={searches || title ? undefined : <TasksHead />}
        empty={
          title ? (
            <p className="lobby-hint profile-tasks-none">
              Nie masz zadania z „{title}” w tytule.
            </p>
          ) : (
            <NoTasksYet />
          )
        }
      />
      <ConfirmDialog
        open={asking}
        title="Usunąć zadanie?"
        keep="Anuluj"
        go="Usuń zadanie"
        danger
        busy={removal.pending || removed}
        busyLabel="Usuwanie…"
        problem={removal.error}
        onKeep={() => setAsking(false)}
        onGo={() => removing && void remove(removing)}
      >
        „{removing?.title}” zniknie z Twoich zadań. Lobby, które już z niego
        korzystają, zostają bez zmian.
      </ConfirmDialog>
      <p className="sr-only" role="status">
        {said ||
          (title && found?.title === title
            ? `Znalezione zadania: ${found.total}`
            : '')}
      </p>
    </section>
  );
}

/** From more tasks than this the list has a search field. */
const searchFrom = 8;

/** Finds a task by words of its title, as they are typed. */
function TaskSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="profile-tasks-search">
      <Icon name="search" />
      <span className="sr-only">Szukaj w tytułach zadań</span>
      <input
        type="search"
        value={value}
        placeholder="Szukaj zadania"
        maxLength={100}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TasksHead() {
  return (
    <div className="profile-tasks-head">
      <h2 className="profile-section-title">Zapisane zadania</h2>
      <p className="profile-section-note">
        Otwórz zadanie, żeby je zmienić, albo użyj go od razu w nowym lobby.
      </p>
      <TransitionLink
        className="codelobby-button button--primary profile-button profile-primary"
        to="/profile/tasks/new"
        transition={taskMorph}
        ahead={loadCreateLobbyPage}
      >
        <Icon name="plus" /> Utwórz zadanie
      </TransitionLink>
    </div>
  );
}

/**
 * While the list is on its way: an empty place marked busy (the profile keeps its panel's height
 * meanwhile, ProfileShowcase) and the spinner only when the wait gets long, so a quick answer
 * shows no flash of it.
 */
function TasksPending() {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), 400);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="lobby-tasks-pending" aria-busy="true">
      {late && <LoadingIndicator label="Ładowanie zadań…" />}
    </div>
  );
}

/**
 * No task saved yet (Primer's empty state): one quiet icon, what is missing, what a task is for,
 * and the one way to the first.
 */
function NoTasksYet() {
  return (
    <div className="profile-empty">
      <Icon name="tasks" className="profile-empty-icon" />
      <h2>Nie masz jeszcze zadań</h2>
      <p>
        Zadanie w Javie przygotujesz raz, a potem użyjesz go w kolejnych lobby.
      </p>
      <TransitionLink
        className="codelobby-button button--primary profile-button"
        to="/profile/tasks/new"
        transition={taskMorph}
        ahead={loadCreateLobbyPage}
      >
        Utwórz pierwsze zadanie
      </TransitionLink>
    </div>
  );
}

/** What tells a task apart on the list: its number, difficulty in words and language. */
function taskFacts(task: {
  id: number;
  difficulty: string | null;
  languages: string[];
}): ReactNode[] {
  const known = task.difficulty ? difficulties[task.difficulty] : undefined;
  return [
    `Nr ${task.id}`,
    known && (
      <span className="lobby-task-difficulty">
        <DifficultyBars difficulty={task.difficulty} />
        {known.label}
      </span>
    ),
    task.languages
      .map((language) => languageNames[language] ?? language)
      .join(', '),
  ].filter(Boolean);
}

/** How a language is named on the list. */
const languageNames: Record<string, string> = {
  JAVA: 'Java',
  CPP: 'C++',
  PYTHON: 'Python',
  JAVASCRIPT: 'JavaScript',
};

/** Difficulty as Linear draws priority: three bars, as many lit as the task is hard. */
export function DifficultyBars({ difficulty }: { difficulty: string | null }) {
  const known = difficulty ? difficulties[difficulty] : undefined;
  return (
    <svg
      className="lobby-pick-bars"
      viewBox="0 0 12 12"
      aria-hidden="true"
      data-bars={known?.bars ?? 0}
    >
      <title>{known ? `Trudność: ${known.label.toLowerCase()}` : ''}</title>
      <rect x="1" y="7" width="2.4" height="4" rx="0.6" />
      <rect x="4.8" y="4.5" width="2.4" height="6.5" rx="0.6" />
      <rect x="8.6" y="2" width="2.4" height="9" rx="0.6" />
    </svg>
  );
}

/** As the server compares titles: small letters, without their marks. */
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ł', 'l');

/** An answer that takes longer than this (ms) is seen to be waited for. */
const lateMs = 500;

function OwnedTaskList({
  page,
  title = '',
  typed = title,
  round = 0,
  fresh,
  onFound,
  onCopied,
  onRemove,
  setPage,
  turned,
  onOpen,
  head,
  empty,
}: {
  page: number;
  /** Only tasks with these words in the title. */
  title?: string;
  /** What is typed by now: the tasks shown that do not match go at once, before the server is asked. */
  typed?: string;
  /** Grows as a task is copied or deleted: the list is asked for anew. */
  round?: number;
  /** A copy just made: brought into sight, and marked for a moment. */
  fresh?: number;
  /** How many tasks there are in all, as each page comes. */
  onFound?: (total: number) => void;
  onCopied?: (id: number, title: string) => void;
  onRemove?: (task: { id: number; title: string }) => void;
  setPage: (page: number) => void;
  turned?: PageTurned;
  /** A task of the list is being opened. */
  onOpen?: () => void;
  /** Over the list when the account has any task at all. */
  head?: ReactNode;
  /** In place of the plain line when the account has no task at all. */
  empty?: ReactNode;
}) {
  // Got ready by the way that led here: the list stands in the page's first picture.
  const wanted = `${page}/${round}/${title}`;
  const [first] = useState(() => {
    const list = title ? undefined : peekTaskList(page);
    return list && { ...list, wanted, title };
  });
  // The list shown until now stays while another one is on its way: from one to the other its rows only move.
  const read = useCallback(
    async (signal: AbortSignal) => ({
      ...(await ((title ? undefined : takeTaskList(page)) ??
        lobbyApi.ownedTasks(page, signal, title))),
      wanted,
      title,
    }),
    [page, title, wanted],
  );
  const { data, error, refresh } = useLobbyResource(
    read,
    undefined,
    undefined,
    undefined,
    undefined,
    first,
  );
  const here = data?.wanted === wanted;
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (here || !data) return;
    const timer = window.setTimeout(() => setLate(true), lateMs);
    return () => {
      window.clearTimeout(timer);
      setLate(false);
    };
  }, [here, data]);
  const place = useTurnedTo(turned, here);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!here || fresh === undefined) return;
    focusInView(
      list.current?.querySelector<HTMLElement>(
        `a[href="/profile/tasks/${fresh}"]`,
      ) ?? null,
    );
  }, [here, fresh]);
  const tellFound = useEffectEvent((total: number) => onFound?.(total));
  const total = here ? data?.total : undefined;
  // Before the list is drawn: the search field of a long one comes with it, not a moment later.
  useLayoutEffect(() => {
    if (total !== undefined) tellFound(total);
  }, [total]);
  // The list has become shorter meanwhile: its last page.
  const last = here ? Math.max(0, data.totalPages - 1) : page;
  useEffect(() => {
    if (page > last) setPage(last);
  }, [page, last, setPage]);
  if (error) return <LoadFailed message={error} onRetry={refresh} />;
  if (!data) return <TasksPending />;

  const all = data.tasks.filter((task) => task.languages.includes('JAVA'));
  const words = plain(typed);
  const closer =
    typed !== data.title && words.startsWith(plain(data.title))
      ? all.filter((task) => plain(task.title).includes(words))
      : all;
  // None of these: there may be some on the pages not here, so nothing is said before the server's answer.
  const tasks = closer.length || (here && data.totalPages <= 1) ? closer : all;
  const [likely] = all;
  return (
    <>
      {/* The form the first task opens in, drawn once out of sight: its code is asked for by then (prepareTaskForm). */}
      {likely && (
        <DrawnAhead
          name="task-form"
          delay={2600}
          load={async () => {
            const [, task] = await Promise.all([
              loadEditTaskPage(),
              fetchTaskAhead(likely.id),
            ]);
            const Form = createLobbyModule?.default;
            return Form && <Form mode="task" task={task} />;
          }}
        />
      )}
      {data.totalPages > 0 && head}
      {/* Always there, also with nothing in it: what comes and goes is seen from it (RowsMotion). */}
      <ul
        ref={list}
        className="lobby-directory-list lobby-task-list"
        aria-busy={!here}
        data-late={late || undefined}
      >
        <RowsMotion
          rows={`${tasks.map(({ id }) => id).join()}/${data.totalPages}/${page}`}
        >
          {tasks.map((task) => (
            <li key={task.id} data-fresh={task.id === fresh || undefined}>
              <div className="lobby-directory-row lobby-task-row">
                {/*
                    The title is the link to the task; under it, quieter, what tells two tasks of
                    the same title apart (its number, difficulty in words, language), also read
                    out with the link.
                  */}
                <div className="lobby-task-main">
                  <TransitionLink
                    className="lobby-task-link"
                    to={`/profile/tasks/${task.id}`}
                    transition={taskMorph}
                    onClick={onOpen}
                    ahead={() =>
                      Promise.all([loadEditTaskPage(), fetchTaskAhead(task.id)])
                    }
                    aria-describedby={`task-meta-${task.id}`}
                  >
                    {task.title}
                  </TransitionLink>
                  <p className="lobby-task-meta" id={`task-meta-${task.id}`}>
                    {taskFacts(task).map((fact, index, facts) => (
                      <span
                        key={index}
                        className="lobby-task-fact"
                        data-fact={
                          index === facts.length - 1 ? 'language' : undefined
                        }
                      >
                        {/* Read as a list ("Nr 5, Łatwe, Java"); the gap is the eye's comma. */}
                        {index > 0 && (
                          <>
                            <span className="sr-only">,</span>{' '}
                          </>
                        )}
                        {fact}
                      </span>
                    ))}
                  </p>
                </div>
                <TransitionLink
                  className="codelobby-button button--secondary lobby-task-use"
                  to={`/lobbies/new?task=${task.id}`}
                  plain
                  ahead={loadCreateLobbyPage}
                  onClick={onOpen}
                  // Its title at once in the lobby's last step.
                  state={{ taskTitle: task.title }}
                  aria-label={`Użyj w lobby: ${task.title}, nr ${task.id}`}
                >
                  Użyj w lobby <Icon name="arrowRight" />
                </TransitionLink>
                {onCopied && onRemove && (
                  <TaskMenu
                    task={task}
                    onCopied={(id) => onCopied(id, task.title)}
                    onRemove={() => onRemove(task)}
                  />
                )}
              </div>
            </li>
          ))}
        </RowsMotion>
      </ul>
      {!tasks.length &&
        (!data.totalPages && empty ? (
          empty
        ) : (
          <p className="lobby-hint">
            {data.totalPages
              ? 'Na tej stronie nie ma zadań w Javie.'
              : 'Nie masz jeszcze zapisanych zadań.'}
          </p>
        ))}
      {data.totalPages > 1 && (
        <nav className="lobby-pagination" aria-label="Strony zadań">
          <Button
            variant="secondary"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Poprzednie
          </Button>
          <span ref={place} tabIndex={-1}>
            <span className="sr-only">Strona </span>
            {page + 1} z {data.totalPages}
          </span>
          <Button
            variant="secondary"
            disabled={page + 1 >= data.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Następne
          </Button>
        </nav>
      )}
    </>
  );
}
