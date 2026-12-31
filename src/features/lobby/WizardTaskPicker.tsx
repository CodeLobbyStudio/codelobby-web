import { useCallback } from 'react';
import type { CSSProperties } from 'react';
import { LoadFailed } from '../../shared/components/LoadFailed';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import { lobbyApi, type OwnedTasks } from './lobbyApi';
import { DifficultyBars } from './MyTasksPage';
import { usePageTurn, useTurnedTo, type PageTurned } from './pageTurn';
import { difficulties } from './taskDifficulty';
import { useLobbyResource } from './useLobbyRequest';

/**
 * „Wybierz z moich zadań” in the wizard: the saved Java tasks as one list of rows, each a checkbox
 * (the whole row clicks), no frame around them. A row says what tells two tasks apart: the
 * title, then quieter its number and difficulty; those picked are tinted violet with a check
 * drawn at the end, or with their place in the session once there are several. While the list comes, three grey rows of its shape; with no task yet, what
 * the list is for and the one way to a first task. Going on without a choice, the list itself
 * says what is missing, right above its rows.
 */
export function WizardTaskPicker({
  first,
  error,
  page,
  onPage,
  ...choice
}: Choice & {
  /** The first page: the wizard has asked for it already, so the list is there at once. */
  first: TaskPage;
  /** Kept by the wizard: back on this step, the list stands where the choice was made. */
  page: number;
  onPage: (page: number) => void;
  /** What is missing, once one goes on without a choice. */
  error?: string;
}) {
  const { turned, turn } = usePageTurn(onPage);
  const paged = { ...choice, page, setPage: turn, turned };
  return (
    <fieldset
      className="wizard-tasks"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? taskErrorId : undefined}
    >
      <legend>Twoje zadania</legend>
      {!!first.data?.totalPages && (
        <p className="wizard-tasks-note">
          Wybierz jedno albo kilka, najwyżej {maxSessionTasks}. Uczestnicy
          zobaczą je w kolejności wyboru.
        </p>
      )}
      {error && (
        <p className="field-error" id={taskErrorId} tabIndex={-1}>
          {error}
        </p>
      )}
      {page === 0 ? (
        <TaskRows {...paged} {...first} />
      ) : (
        <LaterTasks {...paged} key={page} />
      )}
    </fieldset>
  );
}

/** A session is to be done in an hour or two, and graded and measured soon after. */
export const maxSessionTasks = 5;

/** Where the wizard looks for a step's message when no field of its own takes the focus. */
export const taskErrorId = 'create-validation-error';

export type TaskPage = {
  data?: OwnedTasks;
  error?: string;
  refresh: () => void;
};

type Choice = {
  /** In the order they were picked, which is the order of the session. */
  selected: number[];
  /** Titles of the tasks picked, also of those on other pages of the list. */
  titles: Record<number, string>;
  onToggle: (task: { id: number; title: string }) => void;
  /** „Napisz nowe zadanie” of the empty list. */
  onNew: () => void;
};

type Paged = Choice & {
  page: number;
  setPage: (page: number) => void;
  turned: PageTurned;
};

function LaterTasks(props: Paged) {
  const { page } = props;
  const read = useCallback(
    (signal: AbortSignal) => lobbyApi.ownedTasks(page, signal),
    [page],
  );
  const { data, error, refresh } = useLobbyResource(read);
  return <TaskRows {...props} data={data} error={error} refresh={refresh} />;
}

function TaskRows({
  data,
  error,
  refresh,
  page,
  setPage,
  turned,
  selected,
  titles,
  onToggle,
  onNew,
}: Paged & TaskPage) {
  const place = useTurnedTo(turned, data !== undefined);
  if (error) return <LoadFailed message={error} onRetry={refresh} />;
  if (!data)
    return (
      <div className="wizard-tasks-pending" aria-busy="true">
        <span className="sr-only">Ładowanie zadań…</span>
        {[0, 1, 2].map((row) => (
          <span key={row} className="wizard-task-ghost" aria-hidden="true">
            <span />
            <span />
          </span>
        ))}
      </div>
    );
  const tasks = data.tasks.filter((task) => task.languages.includes('JAVA'));
  if (!tasks.length && !data.totalPages)
    return (
      <div className="wizard-tasks-empty">
        <span className="wizard-tasks-empty-icon" aria-hidden="true">
          <Icon name="tasks" />
        </span>
        <p className="wizard-tasks-empty-title">
          Nie masz jeszcze zapisanych zadań
        </p>
        <p>
          Każde nowe zadanie zapisze się tutaj. Następnym razem wybierzesz je
          jednym kliknięciem.
        </p>
        <Button
          variant="secondary"
          className="wizard-tasks-new"
          onClick={onNew}
        >
          <Icon name="pencil" /> Napisz nowe zadanie
        </Button>
      </div>
    );
  // Several, or some not on this page of the list: all of them are named over it.
  const named =
    selected.length > 1 ||
    selected.some((id) => !tasks.some((task) => task.id === id));
  return (
    <>
      {named && (
        <p className="wizard-tasks-note wizard-tasks-picked" role="status">
          {selected.length > 1 ? 'Wybrane zadania: ' : 'Wybrane zadanie: '}
          <strong>
            {selected
              .map((id, index) => {
                const title = titles[id] || `nr ${id}`;
                return selected.length > 1 ? `${index + 1}. ${title}` : title;
              })
              .join(', ')}
          </strong>
        </p>
      )}
      {tasks.length ? (
        <div className="wizard-task-list">
          {tasks.map((task, index) => {
            const known = task.difficulty
              ? difficulties[task.difficulty]
              : undefined;
            const place = selected.indexOf(task.id);
            const checked = place >= 0;
            const full = !checked && selected.length >= maxSessionTasks;
            return (
              <label
                key={task.id}
                className="wizard-task"
                data-checked={checked ? '' : undefined}
                data-full={full || undefined}
                style={{ '--row': index } as CSSProperties}
              >
                <input
                  type="checkbox"
                  name="owned-task"
                  aria-label={`${task.title}, nr ${task.id}${
                    known ? `, ${known.label.toLowerCase()}` : ''
                  }${checked && selected.length > 1 ? `, ${place + 1}. w sesji` : ''}`}
                  disabled={full}
                  checked={checked}
                  onChange={() => onToggle(task)}
                />
                <span className="wizard-task-text" aria-hidden="true">
                  <span className="wizard-task-title">{task.title}</span>
                  <span className="wizard-task-meta">
                    Nr {task.id}
                    {known && (
                      <>
                        {' · '}
                        <DifficultyBars difficulty={task.difficulty} />
                        {known.label}
                      </>
                    )}
                  </span>
                </span>
                <span className="wizard-task-mark" aria-hidden="true">
                  {checked && selected.length > 1 ? (
                    <b>{place + 1}</b>
                  ) : (
                    <Icon name="check" />
                  )}
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <p className="wizard-tasks-note">
          Na tej stronie nie ma zadań w Javie.
        </p>
      )}
      {data.totalPages > 1 && (
        <nav className="wizard-tasks-pages" aria-label="Strony zadań">
          <Button
            variant="secondary"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <Icon name="arrowLeft" /> Poprzednie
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
            Następne <Icon name="arrowRight" />
          </Button>
        </nav>
      )}
    </>
  );
}
