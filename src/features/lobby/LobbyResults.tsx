import {
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { HistoryMove } from '../../app/historyMove';
import { methodPath } from '../../app/pages/guide/guides';
import { LoadFailed } from '../../shared/components/LoadFailed';
import { Alert } from '../../shared/components/Alert';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { avatarTones, type AvatarTone } from '../../shared/avatar';
import { Icon } from '../../shared/components/Icon';
import { GradingQueueHint } from './CapacityHints';
import { gradePending, gradeTone, gradeVerdict, measuring } from './gradeText';
import { peopleOf } from './lobbyPeople';
import {
  referenceTitle,
  lobbyApi,
  type Lobby,
  type SpeedRanking,
  type SubmissionGrade,
} from './lobbyApi';
import { ResultsChart } from './ResultsChart';
import {
  byPlace,
  milliseconds,
  percent,
  placeReason,
  placeRule,
  rankingMessage,
  rankingView,
  toReference,
  type RankingView,
  type ResultLink,
} from './resultsModel';
import { DrawnAhead } from './DrawnAhead';
import { OutsideTable, RankingTable, type OutsideRow } from './ResultsRanking';
import { flowClose, flowOpen, revealDistance } from './revealCard';
import { useDisclosureMotion } from './useDisclosureMotion';
import { focusOnRow } from './pageTurn';
import { lobbyPollMs, type LobbyLive } from './useLobbyEvents';
import { polish } from '../workspace/runTypes';
import { whenSettled } from '../workspace/whenIdle';
import { useFocusKept } from './useFocusKept';
import { ResultsSummary } from './ResultsSummary';
import type { SummaryCell, SummaryRow } from './resultsCsv';
import {
  unchangedAsBefore,
  useLobbyAction,
  useLobbyResource,
} from './useLobbyRequest';
import {
  fetchReviewAhead,
  forgetReviewSeen,
  reviewSeen,
  peekGraded,
  peekRankings,
  prepareReviewPage,
  readGraded,
  lobbyAnew,
  readRankings,
  resultsAnew,
  type GradedSubmission,
} from './reviewAhead';

/** Nothing to fetch: one and the same empty list, so a page opened with it is not drawn twice. */
const noRankings: SpeedRanking[] = [];
const noGrades: GradedSubmission[] = [];
import './lobby-outcome.css';

const unavailableReasons: Record<string, string> = {
  NO_ACCEPTED_SOLUTIONS:
    'Żadne rozwiązanie nie przeszło testów, więc nie było czego mierzyć.',
  REFERENCE_UNSTABLE: 'Czas wzorca za mocno się wahał.',
  REFERENCE_FAILED: 'Wzorzec nie ukończył pomiarów.',
  SOLUTION_RECHECK_FAILED: 'Jedno z rozwiązań nie ukończyło pomiaru poprawnie.',
  RANKING_TIMEOUT: 'Pomiar nie zmieścił się w czasie.',
  ARCHIVE_BUDGET_EXCEEDED: 'Rozwiązania przekroczyły limit danych pomiaru.',
  RANKING_ENGINE_UNAVAILABLE: 'Serwer, który mierzy czasy, był niedostępny.',
};

/** Who each member is, for the host: the name, with the student number under it (if given). */
function resultPeople(lobby: Lobby) {
  const people = peopleOf(lobby);
  const numbers = new Map(
    (lobby.participantProgress ?? []).map(({ userId, studentNumber }) => [
      userId,
      studentNumber,
    ]),
  );
  for (const [userId, { name }] of people) {
    const number = numbers.get(userId);
    people.set(userId, {
      name,
      detail: number ? `Nr indeksu ${number}` : undefined,
    });
  }
  return people;
}

// Poll conditions live outside the components: useLobbyResource restarts when they change.
function stillMeasuring(list: SpeedRanking[]) {
  return list.some(({ status }) => measuring.includes(status));
}

function stillGrading(list: GradedSubmission[]) {
  return list.some(({ grade }) => gradePending(grade));
}

/** Below this the anchor finishes so fast that JVM start-up is a large part of every time. */
const shortAnchorMs = 500;

function testCounts(grade: SubmissionGrade) {
  if (grade.state !== 'FINISHED') return undefined;
  const passed = grade.publicTests.passed + grade.hiddenTests.passed;
  const total = grade.publicTests.total + grade.hiddenTests.total;
  return total ? { passed, total } : undefined;
}

/** The order of those without a place: accepted, being checked, then by the tests passed. */
function closeness(grade: SubmissionGrade) {
  if (gradeTone(grade) === 'passed') return 3;
  if (gradePending(grade)) return 2;
  const counts = testCounts(grade);
  return counts ? counts.passed / counts.total : -1;
}

/** What happens after the session, step by step: what is done, what is going on, what is next. */
type Step = {
  key: string;
  title: string;
  state: 'todo' | 'active' | 'done';
  status?: string;
  /** A share done (0–1), or a measurement under way with no share to tell. */
  meter?: number | 'running';
  note?: string;
};

function Steps({ steps, live }: { steps: Step[]; live?: boolean }) {
  return (
    <ol className="outcome-steps" aria-live={live ? 'polite' : undefined}>
      {steps.map((step, index) => (
        <li key={step.key} data-state={step.state}>
          <span className="outcome-step-mark" aria-hidden="true">
            {step.state === 'done' ? <Icon name="check" /> : index + 1}
          </span>
          <div className="outcome-step-body">
            <div className="outcome-step-line">
              <strong>{step.title}</strong>
              {step.status && <span>{step.status}</span>}
            </div>
            {step.meter !== undefined && (
              <span
                className="outcome-meter"
                data-running={step.meter === 'running' || undefined}
                aria-hidden="true"
              >
                <span
                  style={
                    typeof step.meter === 'number'
                      ? { width: `${step.meter * 100}%` }
                      : undefined
                  }
                />
              </span>
            )}
            {step.note && <small>{step.note}</small>}
          </div>
        </li>
      ))}
    </ol>
  );
}

type Counts = {
  accepted: number;
  checking: number;
  failed: number;
  /** Their check was broken off, so nothing is known of them. */
  unjudged: number;
  missing: number;
};

/**
 * How it went, as in the running session: one bar in parts, each named and counted under it, and
 * at the end of that line what can be done about the tests (`children`).
 */
function Progress({
  counts,
  children,
}: {
  counts: Counts;
  children?: ReactNode;
}) {
  const parts = (
    [
      ['submitted', 'Zaliczone', counts.accepted],
      ['checking', 'Sprawdzane', counts.checking],
      ['failed', 'Niezaliczone', counts.failed],
      ['unjudged', 'Bez oceny', counts.unjudged],
      ['idle', 'Bez rozwiązania', counts.missing],
    ] as const
  ).filter(([, , count]) => count > 0);
  if (!parts.length) return null;
  return (
    <div className="lobby-clock-progress">
      <span className="lobby-clock-bars" aria-hidden="true">
        {parts.map(([part, , count]) => (
          <span key={part} data-part={part} style={{ flexGrow: count }} />
        ))}
      </span>
      <div className="outcome-legend-line">
        <div
          className="lobby-clock-legend"
          role="list"
          aria-label="Wyniki testów"
        >
          {parts.map(([part, label, count]) => (
            <span key={part} role="listitem" data-part={part}>
              {label} {count}
            </span>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * A button of the results. Pointed at, its icon makes the move it stands for (the plane sets off,
 * the arrow goes round); once pressed its words change in place, so nothing around it moves.
 */
function OutcomeButton({
  quiet,
  icon,
  busy,
  disabled,
  busyLabel,
  onClick,
  children,
}: {
  /** Beside the counts, for now and then: no fill until pointed at. */
  quiet?: boolean;
  icon: 'send' | 'play' | 'rerun';
  busy: boolean;
  disabled: boolean;
  busyLabel: string;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      className={
        quiet
          ? 'outcome-again'
          : 'codelobby-button button--primary lobby-primary outcome-main'
      }
      data-icon={icon}
      disabled={disabled}
      aria-busy={busy || undefined}
      onClick={onClick}
    >
      <Icon name={icon} />
      <span className="outcome-button-words">
        <span aria-hidden={busy || undefined}>{children}</span>
        <span aria-hidden={!busy || undefined}>{busyLabel}</span>
      </span>
    </button>
  );
}

/** The ring of the session's clock, here with a count (or a mark) in the middle. */
function Ring({
  share = 0,
  turning,
  value,
  unit,
}: {
  /** How much of it is drawn, 0–1. */
  share?: number;
  /** Something is under way that has no share to tell. */
  turning?: boolean;
  value: ReactNode;
  unit?: string;
}) {
  const length = 2 * Math.PI * 44;
  return (
    <span
      className="lobby-clock-ring"
      data-turning={turning || undefined}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100">
        <circle className="lobby-clock-track" cx="50" cy="50" r="44" />
        {(share > 0 || turning) && (
          <circle
            className="lobby-clock-arc"
            cx="50"
            cy="50"
            r="44"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - (turning ? 0.25 : share))}
          />
        )}
      </svg>
      <span className="lobby-clock-minutes">
        <strong>{value}</strong>
        {unit && <small>{unit}</small>}
      </span>
    </span>
  );
}

/**
 * The state of the results and what can be done about it: the very card the running session has
 * (a ring, what is going on, the bar, the action at the side), so the session's end changes what
 * the card says and not how the page looks.
 */
function StatusCard({
  stage,
  ring,
  title,
  text,
  counts,
  again,
  action,
  children,
}: {
  stage: 'finished' | 'pending' | 'ready' | 'published';
  ring: ReactNode;
  /** The state in a few words. */
  title: string;
  text: ReactNode;
  counts?: Counts;
  /** Beside the counts: the tests run again. */
  again?: ReactNode;
  /** The one thing to do next, at the side. */
  action?: ReactNode;
  children?: ReactNode;
}) {
  // What the card says changes in place (tests started, results shared): the new words come in
  // softly, but not when the card itself has just come.
  const [first] = useState(title);
  return (
    <div
      className="lobby-clock outcome-status"
      data-stage={stage}
      data-changed={title !== first || undefined}
    >
      {ring}
      <div className="lobby-clock-body">
        {/* Named for a screen reader as the results; the state itself is what is read first. */}
        <h2
          id="results-heading"
          className="lobby-clock-left"
          tabIndex={-1}
          data-stage-focus=""
        >
          <span className="sr-only">Wyniki sesji: </span>
          <span key={title}>{title}</span>
        </h2>
        <div key={stage} className="outcome-status-text">
          {text}
        </div>
        {counts && <Progress counts={counts}>{again}</Progress>}
      </div>
      {action && <div className="outcome-action">{action}</div>}
      {children}
    </div>
  );
}

/**
 * Results of a finished session. The host starts the tests and the speed measurement with
 * "Uruchom testy", follows them, looks at every task's ranking and then shares the results. A
 * participant sees the shared results: themselves, the reference solutions and everyone else as
 * "Uczestnik 1, 2…".
 */
type ResultsProps = {
  lobby: Lobby;
  onLobby: () => void;
  /** The lobby's live stream: a new version reloads the results. */
  live?: LobbyLive;
};

export function LobbyResults(props: ResultsProps) {
  const { role, resultsPublished } = props.lobby;
  const waited = role !== 'HOST' && !resultsPublished;
  // Whether one waited here for the host: only then is their sharing news.
  const [waitedHere, setWaitedHere] = useState(waited);
  if (waited && !waitedHere) setWaitedHere(true);
  return (
    <>
      <ResultsNow {...props} />
      <p className="sr-only" role="status">
        {waitedHere && resultsPublished ? 'Prowadzący udostępnił wyniki.' : ''}
      </p>
    </>
  );
}

function ResultsNow({ lobby, onLobby, live }: ResultsProps) {
  const isHost = lobby.role === 'HOST';
  const action = useLobbyAction();
  useFocusKept(action.pending, lobby.evaluationRequested ? 'asked' : 'before');
  async function runTests() {
    if (
      await action.submit((signal) =>
        lobbyApi
          .requestEvaluation(lobby.id, signal)
          .then(() => resultsAnew(lobby.id)),
      )
    )
      onLobby();
  }

  if (isHost && !lobby.evaluationRequested && !lobby.resultsPublished) {
    const handedIn = (lobby.participantProgress ?? []).reduce(
      (count, { tasks }) =>
        count +
        Object.values(tasks).filter((state) => state === 'SUBMITTED').length,
      0,
    );
    return (
      <section
        id="wyniki-lobby"
        className="outcome outcome-start"
        aria-label="Wyniki sesji"
      >
        <StatusCard
          stage="finished"
          ring={
            <Ring
              value={handedIn}
              unit={polish(handedIn, 'oddane', 'oddane', 'oddanych')}
            />
          }
          title={
            handedIn > 0
              ? `${handedIn} ${polish(handedIn, 'rozwiązanie czeka', 'rozwiązania czekają', 'rozwiązań czeka')} na sprawdzenie`
              : 'Nikt nie oddał rozwiązania'
          }
          text="Wyniki zobaczysz tutaj, zanim je udostępnisz."
          action={
            <OutcomeButton
              icon="play"
              onClick={() => void runTests()}
              busy={action.pending}
              disabled={action.pending}
              busyLabel="Uruchamianie…"
            >
              Uruchom testy
            </OutcomeButton>
          }
        >
          <Steps
            steps={[
              {
                key: 'tests',
                title: 'Testy rozwiązań',
                state: 'todo',
                note: 'Każde oddane rozwiązanie przejdzie testy publiczne i ukryte.',
              },
              ...(lobby.speedRankingAvailable
                ? [
                    {
                      key: 'speed',
                      title: 'Pomiar szybkości',
                      state: 'todo' as const,
                      note: 'Zaliczone biegną na zmianę ze wzorcami, na tym samym sprzęcie.',
                    },
                  ]
                : []),
              {
                key: 'share',
                title: 'Udostępnienie',
                state: 'todo',
                note: 'Ty decydujesz, kiedy uczestnicy zobaczą wyniki.',
              },
            ]}
          />
        </StatusCard>
        {action.error && (
          <Alert title={action.error} variant="error" announce />
        )}
      </section>
    );
  }
  if (!isHost && !lobby.resultsPublished) {
    return (
      <section
        id="wyniki-lobby"
        className="outcome outcome-wait"
        aria-label="Wyniki sesji"
      >
        <StatusCard
          stage="pending"
          ring={<Ring turning value={<Icon name="clock" />} />}
          title="Czekamy na prowadzącego"
          text="Prowadzący sprawdza rozwiązania. Twoja ocena i miejsce w rankingu pojawią się tutaj same, gdy prowadzący udostępni wyniki."
        />
      </section>
    );
  }
  return (
    <ResultsBoard lobby={lobby} onLobby={onLobby} action={action} live={live} />
  );
}

function ResultsBoard({
  lobby,
  onLobby,
  action,
  live,
}: {
  lobby: Lobby;
  onLobby: () => void;
  action: ReturnType<typeof useLobbyAction>;
  live?: LobbyLive;
}) {
  const isHost = lobby.role === 'HOST';
  // Both are asked again at every event of the lobby's stream, whatever it was about.
  // What the click that led here has fetched stands in the first picture; nothing to fetch is
  // known at once.
  const [firstRankings] = useState(() =>
    lobby.speedRankingAvailable ? peekRankings(lobby.id) : noRankings,
  );
  const [firstGrades] = useState(() =>
    isHost ? peekGraded(lobby.id) : noGrades,
  );
  const loadRankings = useMemo(
    () =>
      unchangedAsBefore(
        (signal: AbortSignal) =>
          lobby.speedRankingAvailable
            ? readRankings(lobby.id, signal)
            : Promise.resolve(noRankings),
        firstRankings,
      ),
    [lobby.id, lobby.speedRankingAvailable, firstRankings],
  );
  const rankings = useLobbyResource(
    loadRankings,
    lobbyPollMs(4000, live),
    stillMeasuring,
    undefined,
    live?.version,
    firstRankings,
  );
  const readGrades = useMemo(
    () =>
      unchangedAsBefore(
        async (signal: AbortSignal): Promise<GradedSubmission[]> =>
          isHost ? readGraded(lobby.id, signal) : noGrades,
        firstGrades,
      ),
    [isHost, lobby.id, firstGrades],
  );
  const graded = useLobbyResource(
    readGrades,
    lobbyPollMs(4000, live),
    stillGrading,
    undefined,
    live?.version,
    firstGrades,
  );

  const { state } = useLocation();
  // By the browser's back it is the solution seen last: this entry of the history may hold one
  // looked at before it. After a reload there is none, and the page opens at its top.
  const byHistory = useContext(HistoryMove);
  const [seen] = useState(() =>
    byHistory ? { id: reviewSeen(lobby.id) } : undefined,
  );
  useEffect(() => forgetReviewSeen(), []);
  const reviewed = seen
    ? seen.id
    : typeof state?.reviewedSubmission === 'number'
      ? (state.reviewedSubmission as number)
      : undefined;
  const people = resultPeople(lobby);
  const grades = graded.data ?? [];
  const finishedGrades = grades.filter(
    ({ grade }) => !gradePending(grade),
  ).length;
  const gradingDone =
    !isHost || (graded.data !== undefined && finishedGrades === grades.length);
  const list = rankings.data ?? [];
  const loaded = rankings.data !== undefined && graded.data !== undefined;
  const measuringNow = list.some(({ status }) => measuring.includes(status));
  const pending = loaded && (!gradingDone || measuringNow);
  const stage = lobby.resultsPublished
    ? 'published'
    : pending
      ? 'pending'
      : 'ready';
  // Said aloud: what is waited for here comes by itself, with nothing pressed.
  const [stageBefore, setStageBefore] = useState(stage);
  const [said, setSaid] = useState('');
  if (loaded && stage !== stageBefore) {
    setStageBefore(stage);
    setSaid(
      stage === 'ready' && stageBefore === 'pending'
        ? 'Wyniki są gotowe do udostępnienia.'
        : '',
    );
  }

  // Which of the two buttons is at work.
  const [doing, setDoing] = useState<'publish' | 'again'>();
  // What went wrong in one stage says nothing about the next.
  const clearProblem = action.clear;
  useEffect(() => clearProblem(), [clearProblem, stage]);
  useFocusKept(action.pending, stage);

  async function publish() {
    setDoing('publish');
    if (
      await action.submit((signal) =>
        lobbyApi
          .publishResults(lobby.id, signal)
          .then(() => lobbyAnew(lobby.id)),
      )
    )
      onLobby();
  }

  // Every solution graded again and the ranking measured again (also after a failure).
  async function runAgain() {
    setDoing('again');
    if (
      await action.submit((signal) =>
        lobbyApi
          .rerunEvaluation(lobby.id, signal)
          .then(() => resultsAnew(lobby.id)),
      )
    ) {
      onLobby();
      rankings.refresh();
      graded.refresh();
    }
  }

  const tasks = [...lobby.tasks].sort((a, b) => a.position - b.position);
  const progress = new Map(
    (lobby.participantProgress ?? []).map(({ userId, tasks }) => [
      userId,
      tasks,
    ]),
  );

  // The host will open the solutions: their page is got ready while the results are read.
  const opensSolutions = isHost && loaded && grades.length > 0;
  useEffect(() => {
    if (opensSolutions)
      return whenSettled(() => void prepareReviewPage().catch(() => undefined));
  }, [opensSolutions]);
  // And drawn once out of sight, with one of them in it.
  const solutionAhead = async () => {
    const { SolutionAhead } = await prepareReviewPage();
    const { id } = grades[0]!;
    const base = { lobby, submissions: grades, rankings: list };
    const [, , shown] = await fetchReviewAhead(base, id);
    return <SolutionAhead base={base} shown={shown} id={id} />;
  };

  // Back from a solution: the row it closes into (reviewMorph), in view and marked, before the
  // page is pictured. An effect, not a layout one: the results may be whole from the first render
  // (fetched ahead), and RouteEffects first puts every new page at its top in an effect of its own.
  useEffect(() => {
    if (!loaded || reviewed === undefined) return;
    const row = document.getElementById(`result-submission-${reviewed}`);
    row?.scrollIntoView({ block: 'center', behavior: 'instant' });
    focusOnRow(row?.matches('a') ? row : row?.querySelector('a'));
  }, [loaded, reviewed]);

  const results = tasks.map((task) => {
    const ranking = list.find(({ taskId }) => taskId === task.taskId);
    const ready = ranking?.status === 'READY';
    const taskGrades = grades.filter(({ taskId }) => taskId === task.taskId);
    const failed = taskGrades.filter(
      ({ grade }) =>
        grade.state === 'FAILED' ||
        (grade.state === 'FINISHED' && grade.verdict !== 'ACCEPTED'),
    );
    const checking = taskGrades.filter(({ grade }) => gradePending(grade));
    // Without a ranking yet everyone graded is listed, so every solution can be opened.
    const unranked = (ready ? failed : taskGrades)
      .slice()
      .sort((a, b) => closeness(b.grade) - closeness(a.grade));
    const submissionOf = new Map(
      taskGrades.map(({ userId, id }) => [userId, id]),
    );
    const ranked = ready ? byPlace(ranking.entries) : [];
    // The order of the page, which the solution's own page steps through.
    const order = [
      ...ranked.flatMap(({ userId }) => {
        const id = userId === undefined ? undefined : submissionOf.get(userId);
        return id === undefined ? [] : [id];
      }),
      ...unranked.map(({ id }) => id),
    ];
    const link = (submissionId: number): ResultLink | undefined =>
      isHost
        ? {
            to: `/lobbies/${lobby.id}/submissions/${submissionId}`,
            state: { reviewOrder: order },
            recent: submissionId === reviewed,
            id: `result-submission-${submissionId}`,
            ahead: () =>
              fetchReviewAhead(
                { lobby, submissions: grades, rankings: list },
                submissionId,
              ),
          }
        : undefined;
    // Everyone else handed nothing in: listed last, so each participant is on the page once.
    const present = new Set([
      ...taskGrades.map(({ userId }) => userId),
      ...ranked.flatMap(({ userId }) => (userId === undefined ? [] : [userId])),
    ]);
    const missing: OutsideRow[] =
      isHost && graded.data !== undefined
        ? lobby.members
            .filter(
              ({ role, userId }) =>
                role === 'PARTICIPANT' && !present.has(userId),
            )
            .map(({ userId }) => ({
              key: `missing-${userId}`,
              name: people.get(userId)?.name ?? `Uczestnik #${userId}`,
              detail: people.get(userId)?.detail,
              verdict:
                progress.get(userId)?.[task.taskId] === 'OPENED'
                  ? 'Nic nie oddano'
                  : 'Nie otwarto zadania',
              tone: 'none',
            }))
        : [];
    const rows: OutsideRow[] = [
      ...unranked.map(({ id, userId, grade }) => ({
        key: 'submission-' + id,
        name: people.get(userId)?.name ?? `Uczestnik #${userId}`,
        detail: people.get(userId)?.detail,
        // A passed or a waiting one is named by its group already.
        verdict:
          gradeTone(grade) === 'failed' ? gradeVerdict(grade) : undefined,
        tests: testCounts(grade),
        tone: gradeTone(grade),
        link: link(id),
      })),
      ...missing,
    ];
    const unjudged = failed.filter(({ grade }) => grade.state === 'FAILED');
    const counts: Counts = {
      accepted: taskGrades.length - failed.length - checking.length,
      checking: checking.length,
      failed: failed.length - unjudged.length,
      unjudged: unjudged.length,
      missing: missing.length,
    };
    const view = ready
      ? rankingView(ranking, people, isHost, (userId) => {
          const id = submissionOf.get(userId);
          return id === undefined ? undefined : link(id);
        })
      : undefined;
    const cellOf = (userId: number): SummaryCell => {
      const solution = taskGrades.find((one) => one.userId === userId);
      if (!solution)
        return {
          verdict:
            progress.get(userId)?.[task.taskId] === 'OPENED'
              ? 'Nic nie oddano'
              : 'Nie otwarto zadania',
          tone: 'none',
        };
      return {
        verdict: gradeVerdict(solution.grade),
        tone: gradeTone(solution.grade),
        tests: testCounts(solution.grade),
        place: ranked.find((entry) => entry.userId === userId)?.bestRank,
      };
    };
    const linkOf = (userId: number) => {
      const id = submissionOf.get(userId);
      return id === undefined ? undefined : link(id);
    };
    return { task, ranking, view, rows, counts, cellOf, linkOf };
  });
  const total = results.reduce(
    (sum, { counts }) => ({
      accepted: sum.accepted + counts.accepted,
      checking: sum.checking + counts.checking,
      failed: sum.failed + counts.failed,
      unjudged: sum.unjudged + counts.unjudged,
      missing: sum.missing + counts.missing,
    }),
    { accepted: 0, checking: 0, failed: 0, unjudged: 0, missing: 0 },
  );
  // Everyone in one table, by surname as on a register. Only for the host, once all is checked.
  const numbers = new Map(
    (lobby.participantProgress ?? []).map(({ userId, studentNumber }) => [
      userId,
      studentNumber,
    ]),
  );
  const surname = (name: string) => name.trim().split(/\s+/).at(-1) ?? '';
  const summary: SummaryRow[] =
    isHost && loaded && !pending
      ? lobby.members
          .filter(({ role }) => role === 'PARTICIPANT')
          .map(({ userId }) => {
            const cells = results.map(({ cellOf }) => cellOf(userId));
            return {
              userId,
              name: people.get(userId)?.name ?? `Uczestnik #${userId}`,
              studentNumber: numbers.get(userId),
              cells,
              passed: cells.filter(({ tone }) => tone === 'passed').length,
            };
          })
          .sort(
            (a, b) =>
              surname(a.name).localeCompare(surname(b.name), 'pl') ||
              a.name.localeCompare(b.name, 'pl'),
          )
      : [];
  // The same for every task: said once, over them, and not under each.
  const neverPrepared =
    rankings.data !== undefined &&
    (tasks.length > 1 || !isHost) &&
    results.every(({ ranking }) => !ranking);
  const handedIn =
    total.accepted + total.checking + total.failed + total.unjudged;
  const loadError = rankings.error || graded.error;
  // Everything is checked and still only the host's: to share, or to check once more.
  const decides = loaded && !lobby.resultsPublished && !pending;
  // Once shared, a check that was broken off cannot be made up for: said before that.
  const unchecked =
    decides &&
    grades.some(({ grade }) => grade.state === 'FAILED' && grade.retryable);

  return (
    <section
      id="wyniki-lobby"
      className="outcome outcome-board"
      aria-label="Wyniki sesji"
      data-stage={stage}
      aria-busy={(!loaded && !loadError) || undefined}
      // Coming back, the bars stand as they were left: they do not grow once more.
      data-returned={reviewed !== undefined || undefined}
    >
      {opensSolutions && <DrawnAhead name="solution" load={solutionAhead} />}
      {!isHost && (
        <header className="outcome-head">
          <h2 id="results-heading">Wyniki sesji</h2>
          <p>
            {neverPrepared
              ? 'Ta sesja nie miała rankingu szybkości. Oceny są niżej, przy zadaniach.'
              : !loaded || results.some(({ view }) => view)
                ? 'Widzisz siebie, wzorce i pozostałych bez nazwisk.'
                : lobby.tasks.some(({ submitted }) => submitted)
                  ? 'Swoją ocenę znajdziesz niżej, przy oddanym zadaniu.'
                  : 'Nie masz w tej sesji oddanego rozwiązania.'}
            {results.filter(({ view }) => view).length > 1 &&
              ' Numery uczestników są osobne w każdym zadaniu.'}
          </p>
        </header>
      )}
      {isHost && (
        <StatusCard
          stage={loaded || lobby.resultsPublished ? stage : 'finished'}
          ring={
            !loaded ? (
              <Ring turning={!loadError} value={<Icon name="clock" />} />
            ) : pending && gradingDone ? (
              <Ring turning value={<Icon name="clock" />} />
            ) : pending ? (
              <Ring
                share={grades.length ? finishedGrades / grades.length : 0}
                value={finishedGrades}
                unit={`z ${grades.length}`}
              />
            ) : (
              <Ring
                share={handedIn ? total.accepted / handedIn : 0}
                value={total.accepted}
                unit={handedIn ? `z ${handedIn}` : 'oddanych'}
              />
            )
          }
          title={
            !loaded
              ? loadError
                ? 'Nie udało się wczytać wyników'
                : 'Wczytujemy wyniki'
              : stage === 'pending'
                ? gradingDone
                  ? 'Mierzymy szybkość rozwiązań'
                  : 'Sprawdzamy rozwiązania'
                : unchecked
                  ? 'Część rozwiązań bez oceny'
                  : stageTitles[stage]
          }
          text={
            <>
              {(loaded || !loadError) && stageTexts[stage]}
              {unchecked &&
                ' Uruchom testy ponownie, zanim udostępnisz wyniki.'}
              {loaded && !gradingDone && (
                <GradingQueueHint className="outcome-queue" />
              )}
            </>
          }
          counts={loaded && !pending ? total : undefined}
          again={
            decides && (
              <OutcomeButton
                quiet
                icon="rerun"
                onClick={() => void runAgain()}
                busy={action.pending && doing === 'again'}
                disabled={action.pending}
                busyLabel="Uruchamianie…"
              >
                Uruchom testy ponownie
              </OutcomeButton>
            )
          }
          action={
            decides && (
              <OutcomeButton
                icon="send"
                onClick={() => void publish()}
                busy={action.pending && doing === 'publish'}
                disabled={action.pending}
                busyLabel="Udostępnianie…"
              >
                Udostępnij wyniki
              </OutcomeButton>
            )
          }
        >
          {pending && (
            <Steps
              live
              steps={[
                {
                  key: 'tests',
                  title: 'Testy rozwiązań',
                  state: gradingDone ? 'done' : 'active',
                  status: `${finishedGrades} z ${grades.length}`,
                  meter: gradingDone
                    ? undefined
                    : grades.length
                      ? finishedGrades / grades.length
                      : 0,
                },
                ...list.map((ranking): Step => ({
                  key: `speed-${ranking.taskId}`,
                  title:
                    list.length > 1
                      ? `Pomiar szybkości · ${ranking.title}`
                      : 'Pomiar szybkości',
                  state: !measuring.includes(ranking.status)
                    ? 'done'
                    : ranking.status === 'RUNNING' ||
                        ranking.status === 'QUEUED'
                      ? 'active'
                      : 'todo',
                  status:
                    ranking.status === 'RUNNING'
                      ? 'trwa'
                      : ranking.status === 'QUEUED'
                        ? 'w kolejce'
                        : ranking.status === 'READY'
                          ? 'gotowe'
                          : ranking.status === 'UNAVAILABLE' ||
                              ranking.status === 'GRADING_BLOCKED'
                            ? 'bez wyniku'
                            : 'po testach',
                  meter: ranking.status === 'RUNNING' ? 'running' : undefined,
                  note:
                    ranking.status === 'RUNNING'
                      ? 'Każde zaliczone rozwiązanie biegnie wiele razy na zmianę ze wzorcami. Przy pełnej grupie trwa to kilkanaście minut na zadanie.'
                      : undefined,
                })),
                {
                  key: 'share',
                  title: 'Udostępnienie',
                  state: 'todo',
                  status: 'gdy wszystko będzie gotowe',
                },
              ]}
            />
          )}
        </StatusCard>
      )}
      {action.error && <Alert title={action.error} variant="error" announce />}
      {loadError && (
        <LoadFailed
          message={loadError}
          onRetry={() => {
            rankings.refresh();
            graded.refresh();
          }}
        />
      )}
      {summary.length > 0 && handedIn > 0 && (
        <ResultsSummary
          lobby={lobby.name}
          titles={tasks.map(({ title }) => title)}
          rows={summary}
          linkOf={(row, task) => results[task]?.linkOf(row.userId)}
        />
      )}
      {neverPrepared && loaded && isHost && (
        <p className="outcome-note">{notPrepared}</p>
      )}
      {/* The tasks come with their results: until then nothing is said about them. */}
      {loaded &&
        results.map(({ task, ranking, view, rows, counts }, index) =>
          // A participant's own tasks and grades are listed below: here only what a ranking adds.
          !isHost && !view && (!ranking || neverPrepared) ? null : (
            <TaskResults
              key={task.taskId}
              title={task.title}
              number={index + 1}
              tone={avatarTones[index % avatarTones.length]!}
              ranking={ranking}
              view={view}
              rankingKnown={rankings.data !== undefined && !neverPrepared}
              handedIn={task.submitted}
              rows={rows}
              // With one task the card above counts the same solutions.
              counts={isHost && tasks.length > 1 ? counts : undefined}
              isHost={isHost}
              hostPending={isHost && (pending || !loaded)}
            />
          ),
        )}
      {isHost && (
        <p className="sr-only" role="status">
          {said}
        </p>
      )}
    </section>
  );
}

const stageTitles = {
  published: 'Udostępnione uczestnikom',
  ready: 'Gotowe do udostępnienia',
} as const;
const stageTexts = {
  published: 'Każdy widzi siebie, wzorce i pozostałych bez nazwisk.',
  pending: 'Wyniki pojawią się tutaj same. Możesz zostawić tę stronę otwartą.',
  ready: 'Widzisz je tylko Ty. Uczestnicy zobaczą innych bez nazwisk.',
} as const;

const notPrepared =
  'Bez rankingu szybkości: zadania nie miały sprawdzonych wzorców przed startem sesji.';

function rounds(count: number) {
  return `${count} ${polish(count, 'rundę', 'rundy', 'rund')}`;
}

// Opened near the bottom of the window, it is seen whole: the page goes up as it unfolds.
const explainMotion = {
  move: flowOpen,
  fold: flowClose,
  reveal: revealDistance,
};

let anchoring: number | undefined;

/**
 * When something above changes its height, the browser keeps in place what is under it (scroll
 * anchoring). With the header just pressed at the top of the window, that header would fly up out
 * of sight instead of its text unfolding below it: not while the text opens or folds.
 */
function keepHeaderInPlace() {
  const { style } = document.documentElement;
  style.overflowAnchor = 'none';
  window.clearTimeout(anchoring);
  anchoring = window.setTimeout(() => {
    style.overflowAnchor = '';
  }, 800);
}

/**
 * How the times and places are worked out, for whoever wants to know, with this measurement's
 * own numbers. Folded away: what is needed to read the ranking stands over it.
 */
function RankingExplained({
  ranking,
  view,
}: {
  ranking: SpeedRanking;
  view: RankingView;
}) {
  const margin = Math.round(((ranking.minimumRatio ?? 1.05) - 1) * 100);
  const bodyId = useId();
  const { listRef, openKey, closingKey, toggle } =
    useDisclosureMotion(explainMotion);
  const open = openKey !== undefined;
  return (
    <div ref={listRef}>
      <div className="outcome-explain" data-motion-id={0}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => {
            keepHeaderInPlace();
            toggle(0);
          }}
        >
          Jak to mierzymy?
          <Icon name="chevron" />
        </button>
        <div
          id={bodyId}
          data-disclosure-body
          hidden={!open && closingKey === undefined}
        >
          <dl>
            <div>
              <dt>Miejsca</dt>
              <dd>{placeRule(view)}</dd>
            </div>
            <div>
              <dt>Pomiar</dt>
              <dd>
                Każde zaliczone rozwiązanie biegło {rounds(ranking.rounds)} na
                zmianę ze wzorcem, w losowej kolejności i na tym samym sprzęcie.
                Liczy się środkowy wynik z tych rund.
                {ranking.discardedRounds > 0 &&
                  ` Odrzuciliśmy ${rounds(ranking.discardedRounds)}, ${ranking.discardedRounds === 1 ? 'w której' : 'w których'} serwer był obciążony i sam wzorzec biegł nierówno.`}
              </dd>
            </div>
            <div>
              <dt>Wyraźnie szybsze</dt>
              <dd>
                Różnica jest większa niż {margin}% i powtarza się w tylu
                rundach, że trudno uznać ją za przypadek.
              </dd>
            </div>
            <div>
              <dt>Podobnie szybko</dt>
              <dd>
                Różnica jest tak mała, że mogła wyjść z samego pomiaru. Dlatego
                97% i 100% wzorca mogą oznaczać to samo.
              </dd>
            </div>
          </dl>
          <TransitionLink className="outcome-method-link" to={methodPath}>
            Dokładny opis: jak mierzymy szybkość <Icon name="arrowRight" />
          </TransitionLink>
        </div>
      </div>
    </div>
  );
}

/** The participant's own result, first of all: the place, the speed and why this place. */
function MyResult({
  view,
  handedIn,
}: {
  view: RankingView;
  handedIn?: boolean;
}) {
  const place = view.places.find(({ people }) => people.some((p) => p.mine));
  const mine = place?.people.find((item) => item.mine);
  if (!place || !mine)
    return (
      <p className="outcome-note">
        {handedIn
          ? 'Twojego rozwiązania nie ma w rankingu: trafiają do niego tylko te, które przeszły wszystkie testy.'
          : 'Nie masz oddanego rozwiązania tego zadania, więc nie ma Cię w rankingu.'}
      </p>
    );
  const people = view.places.flatMap((one) => one.people).length;
  const shared = place.people.length - 1;
  return (
    <div className="lobby-clock outcome-mine" data-medal={place.medal}>
      <Ring
        share={(people - place.place + 1) / people}
        value={`${place.place}.`}
        unit={`z ${people}`}
      />
      <div className="lobby-clock-body">
        <span className="outcome-mine-label">
          Twoje miejsce
          {/* The ring shows it large, but only to the eyes. */}
          <span className="sr-only">
            : {place.place}. z {people}
          </span>
        </span>
        <strong className="lobby-clock-left">
          <span>
            {place.medal && <Icon name="star" />}
            {placeReason(place)}
          </span>
        </strong>
        {shared > 0 && (
          <div className="outcome-status-text">
            Dzielisz to miejsce z {shared}{' '}
            {polish(shared, 'osobą', 'osobami', 'osobami')}.
          </div>
        )}
      </div>
      <div className="outcome-mine-speed">
        <strong>{percent(mine.speed)}</strong>
        <span>
          {mine.words}
          {toReference(mine)}
        </span>
        <small>{milliseconds(mine.cpuMs)}</small>
      </div>
    </div>
  );
}

function TaskResults({
  title,
  number,
  tone,
  ranking,
  view,
  rankingKnown,
  handedIn,
  rows,
  counts,
  isHost,
  hostPending,
}: {
  title: string;
  /** Its number and colour in the lobby's list of tasks. */
  number: number;
  tone: AvatarTone;
  ranking?: SpeedRanking;
  /** The ranking once it is ready. */
  view?: RankingView;
  /** The rankings were read: without one here none was prepared for the task before the start. */
  rankingKnown: boolean;
  /** Whether the participant looking handed this task in. */
  handedIn?: boolean;
  /** Everyone without a place: failed, still checked or nothing handed in. */
  rows: OutsideRow[];
  /** How this task went, when there are several. */
  counts?: Counts;
  /** The host also gets advice on the ranking's precision. */
  isHost: boolean;
  /** The steps above already say what is being measured. */
  hostPending: boolean;
}) {
  const anchor = view?.references.find((reference) => reference.anchor);
  const message = view && rankingMessage(view);
  const note = view
    ? undefined
    : ranking?.status === 'UNAVAILABLE'
      ? `Bez rankingu szybkości. ${
          unavailableReasons[ranking.reason ?? ''] ??
          'Nie udało się zmierzyć czasów.'
        }`
      : ranking?.status === 'GRADING_BLOCKED'
        ? 'Bez rankingu szybkości. Pomiar czasu jest niedostępny po błędzie oceniania.'
        : ranking
          ? hostPending
            ? undefined
            : 'Pomiar szybkości jeszcze trwa.'
          : rankingKnown
            ? notPrepared
            : undefined;
  return (
    <section className="outcome-task" aria-label={title}>
      <header className="outcome-task-head">
        <span
          className="outcome-task-number"
          data-tone={tone}
          aria-hidden="true"
        >
          {number}
        </span>
        <h3>{title}</h3>
      </header>
      {counts && <Progress counts={counts} />}
      {!isHost && view && <MyResult view={view} handedIn={handedIn} />}
      {note && (
        <p
          className="outcome-note"
          role={
            ranking && ranking.status !== 'UNAVAILABLE' ? 'status' : undefined
          }
        >
          {note}
        </p>
      )}
      {view && ranking && (
        <section className="outcome-part" aria-label="Ranking szybkości">
          <header className="outcome-part-head">
            <h4>Ranking szybkości</h4>
            <p>
              {isHost && message && `${message} `}
              Im więcej procent, tym szybciej
              {anchor &&
                `; 100% to ${referenceTitle(anchor.name).replace(/^W/, 'w')}`}
              .
            </p>
          </header>
          <ResultsChart view={view} label={`Szybkość rozwiązań: ${title}`} />
          <RankingTable view={view} label={`Ranking szybkości: ${title}`} />
          <RankingExplained ranking={ranking} view={view} />
          {isHost && anchor && anchor.cpuMs < shortAnchorMs && (
            <p className="outcome-footnote">
              Wzorzec działa tylko {Math.round(anchor.cpuMs)} ms, a sporą część
              tego czasu zajmuje samo uruchomienie Javy, więc różnice wychodzą
              mniejsze, niż są. Większe dane w testach ukrytych dadzą
              dokładniejszy ranking.
            </p>
          )}
        </section>
      )}
      <OutsideTable
        title={view ? 'Bez miejsca w rankingu' : 'Rozwiązania'}
        note={
          view
            ? 'Do rankingu trafiają tylko rozwiązania, które przeszły wszystkie testy.'
            : undefined
        }
        rows={rows}
      />
    </section>
  );
}
