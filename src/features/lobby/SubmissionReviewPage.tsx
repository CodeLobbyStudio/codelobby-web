import { onceNeeded } from '../../shared/onceNeeded';
import { useCallback, useEffect, useEffectEvent, useMemo, useRef } from 'react';
import {
  Link,
  useHref,
  useLinkClickHandler,
  useLocation,
  useParams,
} from 'react-router-dom';
import { PageMessage } from '../../shared/components/PageMessage';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import { Avatar } from '../../shared/components/Avatar';
import { avatarTones } from '../../shared/avatar';
import { WorkspaceLoading } from '../workspace/WorkspaceLoading';
import { useDocumentTitle } from '../../app/useDocumentTitle';
import {
  reviewMorph,
  useMorphEntrance,
} from '../../app/pages/profile/taskMorph';
import type { TransitionKind } from '../../app/pageTransition';
import { SwapText } from '../workspace/SwapText';
import { Yielding } from '../workspace/Yielding';
import { TaskWorkspace } from '../workspace/TaskWorkspace';
import { withCodeMethod } from '../workspace/codeMethod';
import { readDocument } from '../workspace/documentLayout';
import { readMethodSignature } from '../workspace/formatTaskDescription';
import { GradeMark, GradeReport, GradeScore } from './GradeReport';
import {
  gradePending,
  gradeTone,
  gradeVerdict,
  measuring,
  speedPlace,
} from './gradeText';
import {
  lobbyApi,
  positiveId,
  type Lobby,
  type LobbySubmission,
  type SpeedRanking,
  type SubmissionGrade,
} from './lobbyApi';
import { peopleOf, type Person } from './lobbyPeople';
import { useSession } from '../auth/session';
import { avatarTone, displayName } from '../../app/pages/profile/identity';
import { WrongAddress } from './WrongAddress';
import {
  fetchResultsAhead,
  noteReviewSeen,
  readReview,
  takeReviewBase,
  type ReviewBase,
  type Shown,
} from './reviewAhead';
import {
  unchangedAsBefore,
  useLobbyAction,
  useLobbyResource,
} from './useLobbyRequest';
import { RootMark } from '../../app/RootMark';
import './lobby.css';
import './submission-review.css';

const submittedTime = onceNeeded(
  () =>
    new Intl.DateTimeFormat('pl-PL', {
      dateStyle: 'short',
      timeStyle: 'short',
    }),
);

/** When the solution was handed in; the word and the year give way first when it is narrow. */
function SubmittedAt({ date }: { date: string }) {
  const submitted = new Date(date);
  const text = submittedTime().format(submitted);
  const year = `.${submitted.getFullYear()}`;
  const [day, time] = text.split(year);
  return (
    <span className="workspace-submitted">
      <Yielding>Oddano </Yielding>
      <time dateTime={date}>
        <SwapText name="day" text={day} />
        <Yielding>{year}</Yielding>
        <SwapText name="time" text={time} />
      </time>
    </span>
  );
}

type Review = Shown['review'];
type Retry = { pending: boolean; error: string; run: () => void };

/** The speed of some task is still being measured, or waits for its grades. */
const stillMeasured = ({ rankings }: ReviewBase) =>
  rankings.some(({ status }) => measuring.includes(status));

function baseReader(lobbyId: number) {
  // The speed ranking is extra: without it the solution still opens, with the last one known.
  let last: SpeedRanking[] = [];
  return unchangedAsBefore(async (signal): Promise<ReviewBase> => {
    // Opened from the results, which have it all already.
    const known = await takeReviewBase(lobbyId);
    if (known) {
      last = known.rankings;
      return known;
    }
    const [lobby, submissions, rankings] = await Promise.all([
      lobbyApi.details(lobbyId, signal),
      lobbyApi.submissions(lobbyId, signal),
      lobbyApi.speedRankings(lobbyId, signal).catch(() => last),
    ]);
    last = rankings;
    return { lobby, submissions, rankings };
  });
}

/**
 * One submitted solution in the task's editor, read-only: any of them for the host, their own for a
 * participant (the server gives them no other).
 */
export default function SubmissionReviewPage() {
  const params = useParams();
  const lobbyId = positiveId(params.lobbyId);
  const submissionId = positiveId(params.submissionId);
  if (lobbyId === null || submissionId === null)
    return (
      <WrongAddress
        title="Nieprawidłowy adres rozwiązania."
        lobbyId={lobbyId}
        back="Wróć do wyników"
      />
    );
  // Stepping to another solution keeps the page: only that solution is loaded.
  return (
    <SubmissionReviewLoader
      key={lobbyId}
      lobbyId={lobbyId}
      submissionId={submissionId}
    />
  );
}

function SubmissionReviewLoader({
  lobbyId,
  submissionId,
}: {
  lobbyId: number;
  submissionId: number;
}) {
  // The lobby, its solutions and grades; the solution itself for each step.
  const loadLobby = useMemo(() => baseReader(lobbyId), [lobbyId]);
  // Solutions asked for already (the one shown and its neighbours in the list):
  // stepping to one of them swaps at once.
  const reviews = useRef(new Map<number, Promise<Shown>>());
  const reviewOf = useCallback(
    (id: number) => {
      let pending = reviews.current.get(id);
      if (!pending) {
        pending = readReview(lobbyId, id);
        reviews.current.set(id, pending);
        // A grade still on its way, or a failed request, is asked again next time.
        pending.then(
          ({ grade }) => {
            if (grade && gradePending(grade)) reviews.current.delete(id);
          },
          () => reviews.current.delete(id),
        );
      }
      return pending;
    },
    [lobbyId],
  );
  const loadReview = useCallback(
    async () => ({ submissionId, ...(await reviewOf(submissionId)) }),
    [reviewOf, submissionId],
  );
  // Once, unless the speed is still being measured: then until it is known.
  const base = useLobbyResource(loadLobby, 4000, stillMeasured);
  // While the grade is being made, it is asked again every few seconds.
  const shown = useLobbyResource(
    loadReview,
    4000,
    useCallback(
      ({ grade }: { grade: SubmissionGrade | null }) =>
        !!grade && gradePending(grade),
      [],
    ),
  );
  const retry = useLobbyAction();
  async function retryGrade(id: number) {
    const result = await retry.submit((signal) =>
      lobbyApi.retrySubmissionGrade(lobbyId, id, signal),
    );
    if (result) {
      reviews.current.delete(id);
      shown.refresh();
      // The ranking waited for this grade: it is measured again.
      base.refresh();
    }
  }
  useEffect(
    () => noteReviewSeen(lobbyId, submissionId),
    [lobbyId, submissionId],
  );
  // Until the results are shared the tests can be run again, from another tab as well: looked at
  // again, the page asks for the grades anew (what is shown stays until they come).
  const onLook = useEffectEvent(() => {
    if (document.hidden || !base.data || base.data.lobby.resultsPublished)
      return;
    reviews.current.clear();
    base.refresh();
    shown.refresh();
  });
  useEffect(() => {
    const look = () => onLook();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);
  // Until the next solution has arrived, the one before stays on screen.
  const data =
    base.data && shown.data ? { ...base.data, ...shown.data } : undefined;
  // Asked again in vain, neither takes away the solution being read: it is asked once more.
  const error =
    (base.data ? '' : base.error) ||
    (shown.data?.submissionId === submissionId ? '' : shown.error);
  const refresh = () => {
    base.refresh();
    shown.refresh();
  };
  const results = `/lobbies/${lobbyId}`;
  const back = { reviewedSubmission: submissionId };
  const submission = data?.submissions.find(
    ({ id }) => id === data.submissionId,
  );
  useDocumentTitle(
    submission
      ? `Rozwiązanie: ${data?.review.title ?? submission.title}`
      : 'Rozwiązanie',
  );

  if (error || (data && !submission)) {
    return (
      <PageMessage
        title={
          error
            ? 'Nie udało się otworzyć rozwiązania'
            : 'Nie ma tego rozwiązania'
        }
        announce
        actions={
          <>
            {error && <Button onClick={refresh}>Spróbuj ponownie</Button>}
            <Link
              className={`codelobby-button button--${error ? 'secondary' : 'primary'}`}
              to={results}
              state={back}
            >
              {data?.lobby.role === 'PARTICIPANT'
                ? 'Wróć do lobby'
                : 'Wróć do wyników'}
            </Link>
          </>
        }
      >
        {error || 'Sprawdź, czy link jest cały.'}
      </PageMessage>
    );
  }
  if (!data || !submission) {
    return (
      <section className="workspace-page">
        <RootMark has="workspace-page-ide" />
        <WorkspaceLoading label="Ładowanie rozwiązania…" />
      </section>
    );
  }
  return (
    <section className="workspace-page">
      <RootMark has="workspace-page-ide" />
      <SubmissionReviewWorkspace
        lobbyId={lobbyId}
        lobby={data.lobby}
        submission={submission}
        submissions={data.submissions}
        grade={data.grade}
        ranking={data.rankings.find(
          ({ taskId }) => taskId === submission.taskId,
        )}
        retry={
          data.lobby.resultsPublished || data.lobby.role !== 'HOST'
            ? undefined
            : {
                pending: retry.pending,
                error: retry.error,
                run: () => void retryGrade(submission.id),
              }
        }
        review={data.review}
        exit={{
          to: results,
          state: back,
          // It closes back into its row of the results (or the one stepped to).
          transition: data.lobby.role === 'HOST' ? reviewMorph : undefined,
          ahead: () => fetchResultsAhead(lobbyId),
        }}
        prefetch={reviewOf}
      />
    </section>
  );
}

/**
 * The page of a solution as it is drawn out of sight from the results (DrawnAhead), before the first one is opened.
 */
export function SolutionAhead({
  base: { lobby, submissions, rankings },
  shown: { review, grade },
  id,
}: {
  base: ReviewBase;
  shown: Shown;
  id: number;
}) {
  const submission = submissions.find((item) => item.id === id);
  if (!submission) return null;
  return (
    <section className="workspace-page">
      <SubmissionReviewWorkspace
        lobbyId={lobby.id}
        lobby={lobby}
        submission={submission}
        submissions={submissions}
        grade={grade}
        ranking={rankings.find(({ taskId }) => taskId === submission.taskId)}
        review={review}
        exit={{
          to: `/lobbies/${lobby.id}`,
          state: undefined,
          ahead: () => Promise.resolve(),
        }}
        prefetch={() => Promise.reject(new Error('out of sight'))}
        aside
      />
    </section>
  );
}

function SubmissionReviewWorkspace({
  lobbyId,
  lobby,
  submission,
  submissions,
  grade,
  ranking,
  retry,
  review,
  exit,
  prefetch,
  aside = false,
}: {
  /** Drawn out of sight: it says nothing on <html> and keeps nothing. */
  aside?: boolean;
  lobbyId: number;
  lobby: Lobby;
  submission: LobbySubmission;
  submissions: LobbySubmission[];
  grade: SubmissionGrade | null;
  ranking?: SpeedRanking;
  retry?: Retry;
  review: Review;
  exit: {
    to: string;
    state: unknown;
    transition?: TransitionKind;
    ahead: () => Promise<unknown>;
  };
  prefetch: (submissionId: number) => Promise<Shown>;
}) {
  const { state } = useLocation();
  useMorphEntrance();
  const people = peopleOf(lobby);
  const own = lobby.role !== 'HOST';
  const session = useSession();
  const me =
    own && session.status === 'authenticated' ? session.user : undefined;
  // A participant's lobby names nobody: the page is about them, and says so.
  const person: Person | undefined = own
    ? { name: 'Twoje rozwiązanie' }
    : people.get(submission.userId);
  const name = person?.name ?? `Uczestnik #${submission.userId}`;
  // The colour they have in the lobby's list of participants.
  const seat = lobby.members
    .filter(({ role }) => role === 'PARTICIPANT')
    .findIndex(({ userId }) => userId === submission.userId);
  const title = review.title ?? submission.title;
  // The order of the results list this page was opened from, else the order of submission.
  const listed: number[] = Array.isArray(state?.reviewOrder)
    ? state.reviewOrder.filter((id: unknown) => typeof id === 'number')
    : [];
  const byId = new Map(submissions.map((item) => [item.id, item]));
  const inList = listed.includes(submission.id);
  const sameTask = inList
    ? listed.flatMap((id) => byId.get(id) ?? [])
    : submissions.filter(({ taskId }) => taskId === submission.taskId);
  // The arrows are a switch: the page and the focus stay where they are (RouteEffects).
  const stepState = {
    fromSwitch: true,
    ...(inList && { reviewOrder: listed }),
  };
  const position = sameTask.findIndex(({ id }) => id === submission.id);
  const previousId = sameTask[position - 1]?.id;
  const nextId = sameTask[position + 1]?.id;
  useEffect(() => {
    for (const id of [previousId, nextId])
      if (id !== undefined) void prefetch(id);
  }, [previousId, nextId, prefetch]);
  const submitted = review.files.map((file) => ({
    path: file.path,
    role: 'EDITABLE' as const,
    content: file.content,
  }));
  // The task's files as the participant saw them, with the submitted code in place of the starter.
  const files = [
    ...review.taskFiles.map(
      (file) => submitted.find(({ path }) => path === file.path) ?? file,
    ),
    ...submitted.filter(
      ({ path }) => !review.taskFiles.some((file) => file.path === path),
    ),
  ];

  // The method as the task gives it (the solution may add helpers of its own).
  const description = withCodeMethod(review.description, review.taskFiles);
  const parameters =
    readMethodSignature(readDocument(description).method)?.parameters ?? [];
  const graded = grade?.state === 'FINISHED' ? grade : undefined;

  return (
    <TaskWorkspace
      subjectKey={submission.id}
      preview={aside}
      title={title}
      description={description}
      files={files}
      onEdit={() => {}}
      exit={{ ...exit, label: own ? 'Wróć do lobby' : 'Wróć do wyników' }}
      // Nothing runs here: the panel shows the grade made when the solution was submitted.
      // Its author comes here for it; the host reads the code first.
      resultsFixed={{ title: 'Ocena', open: own }}
      resultsMark={graded && <GradeMark verdict={graded.verdict} />}
      review={{
        submitted: <SubmittedAt date={submission.submittedAt} />,
        person: (
          <div className="workspace-person">
            <span className="workspace-person-mark">
              <Avatar
                className="logout-account-avatar"
                swap="avatar"
                name={me ? displayName(me) || me.email : person?.name}
                tone={
                  me
                    ? avatarTone(me)
                    : avatarTones[Math.max(0, seat) % avatarTones.length]
                }
              />
            </span>
            <div className="workspace-person-name">
              <h1>
                <span data-swap="name">{name}</span>
              </h1>
              {person?.detail && (
                <span className="workspace-person-detail">
                  <SwapText name="detail" text={person.detail} />
                </span>
              )}
            </div>
            {grade && (
              <span
                className="lobby-verdict"
                data-tone={gradeTone(grade)}
                data-swap-box="verdict"
              >
                <span data-swap="verdict">
                  {gradeTone(grade) !== 'pending' && (
                    <VerdictMark passed={gradeTone(grade) === 'passed'} />
                  )}
                  {gradeVerdict(grade)}
                </span>
              </span>
            )}
          </div>
        ),
        pager:
          !own && sameTask.length > 1 ? (
            <nav
              className="workspace-pager"
              aria-label="Inne rozwiązania tego zadania"
            >
              <PagerStep
                lobbyId={lobbyId}
                target={sameTask[position - 1]}
                state={stepState}
                people={people}
                label="Poprzednie"
                icon="arrowLeft"
              />
              <span className="workspace-pager-count">
                {/* As wide as the last number, so „z 13” never moves. */}
                <span
                  className="workspace-pager-current"
                  style={{ minWidth: `${String(sameTask.length).length}ch` }}
                >
                  <span data-swap="position">{position + 1}</span>
                </span>{' '}
                z {sameTask.length}
              </span>
              <PagerStep
                lobbyId={lobbyId}
                target={sameTask[position + 1]}
                state={stepState}
                people={people}
                label="Następne"
                icon="arrowRight"
              />
            </nav>
          ) : undefined,
      }}
      runStatus={graded && <GradeScore grade={graded} />}
      results={
        <GradeReport
          grade={grade}
          names={parameters.map(({ name }) => name)}
          speed={speedPlace(ranking, submission.userId, grade)}
          retry={retry}
          awaited={own && !lobby.resultsPublished}
        />
      }
    />
  );
}

function PagerStep({
  lobbyId,
  target,
  state,
  people,
  label,
  icon,
}: {
  lobbyId: number;
  target?: LobbySubmission;
  /** The list order, carried on to the next solution. */
  state?: unknown;
  people: Map<number, Person>;
  label: string;
  icon: 'arrowLeft' | 'arrowRight';
}) {
  const to = target ? `/lobbies/${lobbyId}/submissions/${target.id}` : '';
  const href = useHref(to);
  const open = useLinkClickHandler(to, { state });
  const name =
    target &&
    (people.get(target.userId)?.name ?? `uczestnik #${target.userId}`);
  const text = name ? `${label}: ${name}` : label;
  // At the end of the list it stays the same link, only off: it dims softly and keeps the focus.
  return (
    <a
      className="workspace-pager-step"
      role="link"
      href={target && href}
      onClick={target && open}
      tabIndex={target ? undefined : -1}
      aria-disabled={!target || undefined}
      aria-label={text}
    >
      <Icon name={icon} />
    </a>
  );
}

/** A full circle with a tick (passed) or a cross, drawn sharp at any size. */
function VerdictMark({ passed }: { passed: boolean }) {
  return (
    <svg className="lobby-verdict-mark" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" />
      <path
        d={
          passed ? 'M4.6 8.3l2.3 2.3 4.6-4.9' : 'M5.4 5.4l5.2 5.2m0-5.2-5.2 5.2'
        }
      />
    </svg>
  );
}
