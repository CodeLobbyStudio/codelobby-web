import { useCallback, useState, type ComponentProps } from 'react';
import { LoadFailed } from '../../shared/components/LoadFailed';
import { Icon } from '../../shared/components/Icon';
import { LoadingIndicator } from '../../shared/components/LoadingIndicator';
import {
  anchorKey,
  lobbyApi,
  referenceCount,
  referenceLabel,
  savedReferenceCount,
  type SpeedRanking,
  type SpeedRankingState,
  type ReferenceSolutions,
} from './lobbyApi';
import type { RankingProblem } from './rankingPrep';
import { peekRankings, readRankings } from './reviewAhead';
import { useLobbyAction, useLobbyResource } from './useLobbyRequest';
import { lobbyPollMs, type LobbyLive } from './useLobbyEvents';
import { onceNeeded } from '../../shared/onceNeeded';
import { usePatientImport } from '../../shared/usePatientImport';

const quantity = onceNeeded(
  () => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 }),
);
const loadReferences = () => import('./SessionReferences');
type SessionReferences = Awaited<ReturnType<typeof loadReferences>>['default'];

/** Extra to the room: while its code is missing the room stays, and this says so in its place. */
function ReferencesWhenHere(props: ComponentProps<SessionReferences>) {
  const { code, failed } = usePatientImport(loadReferences, true);
  if (code) return <code.default {...props} />;
  return failed ? (
    <p className="speed-ranking-status" role="status">
      Nie udało się wczytać edytora wzorców. Ponawiamy próbę, możesz też
      odświeżyć stronę.
    </p>
  ) : (
    <LoadingIndicator label="Ładowanie wzorców…" />
  );
}
const rankingStatus: Record<SpeedRankingState, string> = {
  UNCONFIGURED: 'Dodaj wzorzec, aby przygotować ranking.',
  PREPARED: 'Wzorce sprawdzone. Pomiar ruszy po sesji, razem z testami.',
  WAITING_FOR_GRADES: 'Trwa ocenianie rozwiązań.',
  GRADING_BLOCKED: 'Ranking czeka na ponowienie przerwanej oceny.',
  QUEUED: 'Pomiar czeka w kolejce.',
  RUNNING: 'Mierzymy czasy zaliczonych rozwiązań.',
  READY: 'Pomiar zakończony.',
  UNAVAILABLE: 'Nie udało się potwierdzić rankingu.',
};

const unavailable: Record<string, string> = {
  NO_ACCEPTED_SOLUTIONS: 'Brak zaliczonych rozwiązań w tym zadaniu.',
  REFERENCE_UNSTABLE: 'Czas wzorca za mocno się wahał.',
  REFERENCE_FAILED: 'Wzorzec nie ukończył wszystkich pomiarów.',
  SOLUTION_RECHECK_FAILED:
    'Co najmniej jedno rozwiązanie nie ukończyło pomiaru poprawnie.',
  RANKING_TIMEOUT: 'Pomiar nie zmieścił się w czasie.',
  ARCHIVE_BUDGET_EXCEEDED: 'Rozwiązania przekroczyły limit danych pomiaru.',
};

function needsMeasurements(tasks: SpeedRanking[]) {
  return tasks.some(
    ({ status }) =>
      status === 'WAITING_FOR_GRADES' ||
      status === 'GRADING_BLOCKED' ||
      status === 'QUEUED' ||
      status === 'RUNNING',
  );
}

export function LobbySpeedRankings({
  lobbyId,
  preparing,
  onPrepare,
  onUnsaved,
  problem,
  viewerId,
  canManage,
  members,
  published,
  live,
}: {
  lobbyId: number;
  preparing: boolean;
  /** References are being checked and saved; once they are, `saved` is true. */
  onPrepare: (busy: boolean, saved?: boolean) => void;
  /** References written here for a task wait to be saved (or no longer do). */
  onUnsaved: (taskId: number, waits: boolean) => void;
  /** Why the ranking of a task could not be prepared (said at the start button as well). */
  problem?: RankingProblem;
  viewerId?: number;
  canManage: boolean;
  members?: { userId: number; displayName?: string }[];
  published: boolean;
  /** The lobby's live stream: a new version reloads the rankings. */
  live?: LobbyLive;
}) {
  // Already here with the click on the lobby in the list: the page comes up whole.
  const [first] = useState(() => peekRankings(lobbyId));
  const read = useCallback(
    (signal: AbortSignal) => readRankings(lobbyId, signal),
    [lobbyId],
  );
  const { data, refresh, error } = useLobbyResource(
    read,
    lobbyPollMs(preparing || published ? undefined : 5000, live),
    needsMeasurements,
    undefined,
    live?.version,
    first,
  );
  const [busy, setBusy] = useState(false);
  // Tasks whose references are being written here: optional, so opened on request as in the wizard.
  const [opened, setOpened] = useState<readonly number[]>([]);
  const action = useLobbyAction();
  /** The task whose references went last: what is wrong with them is said there. */
  const [sent, setSent] = useState<number>();
  async function prepare(task: SpeedRanking, solutions: ReferenceSolutions) {
    setBusy(true);
    setSent(task.taskId);
    onPrepare(true);
    let saved = false;
    try {
      const result = await action.submit((signal) =>
        lobbyApi.prepareSpeedRanking(lobbyId, task, solutions, signal),
      );
      saved = result !== undefined;
      if (saved) refresh();
      return saved;
    } finally {
      onPrepare(false, saved);
      setBusy(false);
    }
  }
  return (
    <section
      className="lobby-card speed-ranking"
      data-aside
      id="ranking-lobby"
      aria-labelledby="speed-ranking-heading"
    >
      <header className="lobby-card-header">
        <h2 id="speed-ranking-heading">Ranking szybkości</h2>
        <p>
          {preparing
            ? 'Po sesji porównamy czasy zaliczonych rozwiązań ze wzorcami zadania; punkt odniesienia to 100%.'
            : 'Czasy zaliczonych rozwiązań względem wzorca zadania.'}
        </p>
      </header>
      <div className="lobby-card-body">
        {error && <LoadFailed message={error} onRetry={refresh} />}
        {!data && !error && <LoadingIndicator label="Ładowanie rankingu…" />}
        {data?.length === 0 && (
          <p className="lobby-hint">W tej sesji nie przygotowano rankingu.</p>
        )}
        {data?.map((task, index) => {
          const saved = savedReferenceCount(task);
          const fromTask = preparing && task.status === 'UNCONFIGURED';
          // Its references did not pass its own tests: they are there, and of no use.
          const refused =
            fromTask &&
            !!saved &&
            !!problem?.lasting &&
            problem.taskId === task.taskId;
          // A task without references: they are written right under it, as in the task form.
          const lacking = preparing && !saved && task.editableFiles.length > 0;
          const writing = lacking && opened.includes(task.taskId);
          return (
            <article
              className="speed-ranking-task"
              data-writing={writing || undefined}
              key={task.taskId}
              data-tone={rankingTones[index % rankingTones.length]}
            >
              <div className="speed-ranking-task-head">
                <span className="lobby-task-number" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{task.title}</h3>
              </div>
              {task.status === 'READY' ? (
                <RankingTable
                  task={task}
                  viewerId={viewerId}
                  members={members}
                />
              ) : (
                <p
                  role="status"
                  className="speed-ranking-status"
                  data-status={
                    refused
                      ? 'UNAVAILABLE'
                      : fromTask
                        ? saved
                          ? 'SAVED'
                          : 'MISSING'
                        : task.status
                  }
                >
                  <span className="lobby-status-dot" aria-hidden="true" />
                  {(published && task.status === 'GRADING_BLOCKED'
                    ? 'Pomiar czasu jest niedostępny po błędzie oceniania.'
                    : '') ||
                    (refused &&
                      'Wzorce z zadania nie nadają się do pomiaru, więc ranking pominie to zadanie.') ||
                    (task.reason && unavailable[task.reason]) ||
                    (fromTask &&
                      (saved
                        ? `Gotowe: ${referenceCount(saved)} z zadania.`
                        : writing
                          ? 'Wystarczy punkt odniesienia (100%). Wzorce zapiszą się tylko w tym lobby.'
                          : 'Zadanie nie ma wzorców, więc ranking je pominie.')) ||
                    rankingStatus[task.status]}
                </p>
              )}
              {task.status === 'GRADING_BLOCKED' && canManage && !published && (
                <a href="#oddane-rozwiazania">Przejdź do ocen zgłoszeń</a>
              )}
              {lacking && !writing && (
                <button
                  type="button"
                  className="speed-ranking-add"
                  onClick={() => setOpened((now) => [...now, task.taskId])}
                >
                  <Icon name="plus" /> Dodaj wzorce
                </button>
              )}
              {/* References belong to the task; here only a task without them gets some. */}
              {writing && (
                <ReferencesWhenHere
                  key={task.taskVersionId}
                  lobbyId={lobbyId}
                  task={task}
                  prepare={prepare}
                  busy={busy}
                  problem={sent === task.taskId ? action.error : undefined}
                  onUnsaved={onUnsaved}
                />
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** The colors of „Utwórz lobby”, one per task, in order. */
const rankingTones = [
  'pink',
  'blue',
  'lime',
  'peach',
  'mint',
  'lilac',
] as const;

function RankingTable({
  task,
  viewerId,
  members,
}: {
  task: SpeedRanking;
  viewerId?: number;
  members?: { userId: number; displayName?: string }[];
}) {
  const max = Math.max(
    1,
    ...task.entries.map((row) => row.upper),
    ...task.references.map((row) => row.upper),
  );
  // Fastest first, like the participants.
  const refs = [...task.references].sort(
    (a, b) => a.relativeTime - b.relativeTime,
  );
  const roundText = `${task.rounds} stabilne rundy`;
  return (
    <>
      <div className="speed-ranking-summary">
        <span>
          <Icon name="checkCircle" /> {roundText}
        </span>
        {!!task.discardedRounds && (
          <span>Odrzucone rundy: {task.discardedRounds}</span>
        )}
      </div>
      {task.entries.length === 0 && (
        <p className="lobby-hint">Brak miejsca w rankingu dla tego zadania.</p>
      )}
      {task.entries.length > 0 && (
        <div
          className="lobby-progress-scroll"
          tabIndex={0}
          role="region"
          aria-label={`Ranking · ${task.title}`}
        >
          <table className="lobby-progress-table speed-ranking-table">
            <thead>
              <tr>
                <th scope="col">Miejsce</th>
                <th scope="col">Uczestnik</th>
                <th scope="col">Mediana CPU</th>
                <th scope="col">Czas względem wzorca</th>
              </tr>
            </thead>
            <tbody>
              {task.entries.map((row) => (
                <tr
                  key={row.userId}
                  data-mine={row.userId === viewerId || undefined}
                >
                  <th scope="row">
                    <span className="speed-ranking-place">
                      {row.bestRank === row.worstRank
                        ? row.bestRank
                        : `${row.bestRank}–${row.worstRank}`}
                    </span>
                  </th>
                  <td>
                    {members
                      ? (members.find((member) => member.userId === row.userId)
                          ?.displayName ?? `#${row.userId}`)
                      : row.userId === viewerId
                        ? 'Ty'
                        : ''}
                  </td>
                  <td>{quantity().format(row.cpuMs)} ms</td>
                  <td>
                    <div className="speed-ranking-ratio">
                      <span>
                        <strong>{quantity().format(row.relativeTime)}×</strong>{' '}
                        <small>
                          ({quantity().format(row.lower)}–
                          {quantity().format(row.upper)}×)
                        </small>
                      </span>
                      <span className="speed-ranking-track" aria-hidden="true">
                        <span
                          style={{
                            width: `${(100 * row.relativeTime) / max}%`,
                          }}
                        />
                        <i style={{ insetInlineStart: `${100 / max}%` }} />
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!!refs.length && (
        <div className="ranking-reference-results" aria-label="Czasy wzorców">
          {refs.map((ref) => (
            <div
              className="ranking-reference-result"
              data-level={ref.level}
              key={ref.level}
            >
              <span>{referenceLabel(task, ref.level)}</span>
              <strong>{quantity().format(ref.relativeTime)}×</strong>
              <small>{quantity().format(ref.cpuMs)} ms CPU</small>
              <span className="speed-ranking-track" aria-hidden="true">
                <span style={{ width: `${(100 * ref.relativeTime) / max}%` }} />
                <i style={{ insetInlineStart: `${100 / max}%` }} />
              </span>
            </div>
          ))}
        </div>
      )}
      <p className="lobby-hint">
        1× oznacza czas wzorca „{referenceLabel(task, anchorKey(task))}”. Zakres
        miejsca oznacza, że pomiary nie rozstrzygnęły kolejności.
      </p>
    </>
  );
}
