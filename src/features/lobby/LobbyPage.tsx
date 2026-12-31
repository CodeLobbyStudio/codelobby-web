import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isPlainClick } from '../../app/pageTransition';
import { roomMorph, useMorphEntrance } from '../../app/pages/profile/taskMorph';
import { LoadFailed } from '../../shared/components/LoadFailed';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { LoadingIndicator } from '../../shared/components/LoadingIndicator';
import { Avatar } from '../../shared/components/Avatar';
import { PageMessage } from '../../shared/components/PageMessage';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { avatarTones } from '../../shared/avatar';
import { useSession } from '../auth/session';
import { useDocumentTitle } from '../../app/useDocumentTitle';
import {
  lobbyApi,
  lobbyStatusLabels,
  positiveId,
  type Lobby,
  type LobbySummary,
  type SubmissionGrade,
} from './lobbyApi';
import { fetchLobbiesAhead, knownLobby } from './lobbyAhead';
import {
  keepLobbyAhead,
  loadSubmissionReviewPage,
  lobbyAnew,
  peekLobbyAhead,
  peekRankings,
  takeLobbyAhead,
} from './reviewAhead';
import {
  fetchWorkspaceAhead,
  loadLobbyWorkspacePage,
  prepareWorkspacePage,
} from './workspaceAhead';
import { whenSettled } from '../workspace/whenIdle';
import {
  anyRanking,
  prepareRankings,
  type RankingProblem,
} from './rankingPrep';
import { useFocusKept } from './useFocusKept';
import { ListMotion } from './ListMotion';
import { ArrivalNews } from './ArrivalNews';
import { useCopy } from './useCopy';
import {
  unchangedAsBefore,
  useLobbyAction,
  useLobbyResource,
} from './useLobbyRequest';
import { DrawnAhead } from './DrawnAhead';
import { lobbyPollMs, useLobbyEvents, type LobbyLive } from './useLobbyEvents';
import { LobbyParticipantProgress } from './LobbyParticipantProgress';
import { LobbyResults } from './LobbyResults';
import { LobbySpeedRankings } from './LobbySpeedRankings';
import { SessionRing } from './SessionRing';
import { clockTime, useSessionTime } from './sessionTime';
import { useSubmissionGrade } from './submissionGrade';
import { gradeTone, gradeVerdict } from './gradeText';
import { GradingQueueHint, LobbyEstimateHint } from './CapacityHints';
import { RootMark } from '../../app/RootMark';
import '../../app/pages/showcase.css';
import '../../app/pages/profile/profile.css';
import './lobby.css';
import './lobby-room.css';
import './lobby-showcase.css';

/** The pastel colors of „Utwórz lobby”, one per task, in order. */
const taskTones = ['pink', 'blue', 'lime', 'peach', 'mint', 'lilac'] as const;

function taskTone(position: number) {
  return taskTones[position % taskTones.length];
}

function isOpen(lobby: Lobby) {
  return (
    lobby.status === 'WAITING' ||
    lobby.status === 'ACTIVE' ||
    (lobby.status === 'FINISHED' && !lobby.resultsPublished)
  );
}

export function LobbyPage() {
  const id = positiveId(useParams().lobbyId);
  if (id === null)
    return (
      <PageMessage
        title="Nieprawidłowy adres lobby"
        announce
        actions={
          <Link className="codelobby-button button--primary" to="/lobbies">
            Moje lobby
          </Link>
        }
      >
        Sprawdź, czy link jest cały.
      </PageMessage>
    );
  return <LiveLobby key={id} id={id} />;
}

/**
 * A lobby in the lobby section's frame, as „Moje lobby” (lobby-showcase.css): the
 * lobby's name with where the session stands and its facts in one line, the way back to the list
 * where the section's switch is, and the room on the white panel. A row of the list opens into
 * the room, and the room closes back into it (roomMorph).
 */
function RoomFrame({
  lobby,
  problem,
  children,
}: {
  /** What is known of the lobby (its summary from the list while its page loads). */
  lobby?: Lobby | LobbySummary;
  /** Nothing to show: said where the lobby's name would stand (the page is not left untitled). */
  problem?: string;
  children: ReactNode;
}) {
  const { lobbyId } = useParams();
  const session = useSession();
  const user = session.status === 'authenticated' ? session.user.id : undefined;
  // Once more when the lobby itself comes, with the entrances of its parts.
  useMorphEntrance(lobby !== undefined && 'joinCode' in lobby);
  return (
    <div className="showcase lobby-showcase lobby-room-showcase">
      <RootMark has="lobby-showcase" />
      <div className="lobby-hero">
        <div className="lobby-hero-text">
          <div className="lobby-hero-layer">
            <h1 id="lobby-title" className="showcase-title">
              {lobby?.name ?? problem ?? '\u00a0'}
            </h1>
            {lobby ? (
              <RoomFacts lobby={lobby} />
            ) : (
              <p className="lobby-hero-lead lobby-room-facts">&nbsp;</p>
            )}
          </div>
        </div>
        <TransitionLink
          className="task-wizard-back"
          to="/lobbies"
          transition={roomMorph}
          state={{ openedLobby: Number(lobbyId) }}
          ahead={
            user === undefined
              ? undefined
              : () => fetchLobbiesAhead(user, Number(lobbyId), lobby)
          }
        >
          <Icon name="arrowLeft" /> Moje lobby
        </TransitionLink>
      </div>
      <div className="showcase-panel profile-panel lobby-showcase-panel lobby-room-panel">
        <div className="profile-panel-body">{children}</div>
      </div>
    </div>
  );
}

/**
 * Where the session stands (in its color, with the word), who you are in it and its settings, in
 * one quiet line under the name: the facts at a glance, no tiles to read one by one.
 */
function RoomFacts({ lobby }: { lobby: Lobby | LobbySummary }) {
  const full = 'joinCode' in lobby ? lobby : undefined;
  return (
    <p className="lobby-hero-lead lobby-room-facts">
      <span className="lobby-room-state" data-status={lobby.status}>
        <span className="lobby-status-dot" aria-hidden="true" />
        <span role="status">{lobbyStatusLabels[lobby.status]}</span>
      </span>
      <span>{lobby.role === 'HOST' ? 'Prowadzisz' : 'Uczestniczysz'}</span>
      {full && (
        <>
          <span className="lobby-room-language">
            {full.allowedLanguages
              .map((language) => (language === 'JAVA' ? 'Java' : language))
              .join(', ')}
          </span>
          <span>{full.durationMinutes} min</span>
          {/* Without the host, as in the card below and in „Moje lobby”. */}
          <span>
            {Math.max(full.memberCount - 1, 0)}/{full.maxParticipants - 1} osób
          </span>
        </>
      )}
    </p>
  );
}

/** The pastel colors of the room (lighter, as the white panel's), one per person. */
const personTones = avatarTones;

/** A person coming in: grows from a little smaller and fades in where they belong. */
const arrival: Keyframe[] = [
  { opacity: 0, transform: 'scale(0.92) translateY(-0.25rem)' },
  { opacity: 1, transform: 'none' },
];

/**
 * Copies to the clipboard and says so on the button itself for a moment (its word becomes
 * „Skopiowano” with a check), where the eyes are; a reader hears it too.
 */
function CopyButton({
  text,
  label,
  done,
  icon,
}: {
  text: string;
  label: string;
  /** What is heard once copied („Kod skopiowany.”). */
  done: string;
  icon: string;
}) {
  const [state, copy] = useCopy(text);
  return (
    <>
      <button
        type="button"
        className="lobby-copy"
        data-state={state}
        onClick={() => void copy()}
      >
        <span key={state} className="lobby-copy-face">
          <Icon name={state === 'done' ? 'check' : icon} />
          {state === 'done'
            ? 'Skopiowano'
            : state === 'failed'
              ? 'Nie udało się'
              : label}
        </span>
      </button>
      <span className="sr-only" role="status">
        {state === 'done'
          ? done
          : state === 'failed'
            ? 'Nie udało się skopiować. Przepisz kod z kafelków.'
            : ''}
      </span>
    </>
  );
}

/**
 * Before the start, for its host: the stage. The code in big colored tiles to read out or
 * copy, beside it the people coming in live (each one arriving with a little pop) and the one
 * filled button, „Rozpocznij sesję”: the moment the session is made for.
 */
function RoomStage({
  lobby,
  invite,
  starting,
  startLabel,
  blocked,
  problem,
  ranking,
  onStart,
}: {
  lobby: Lobby;
  invite: string;
  /** The speed ranking being prepared in the background, or ready (none: not part of it). */
  ranking?: 'preparing' | 'ready';
  starting: boolean;
  startLabel: string;
  blocked: boolean;
  problem?: ReactNode;
  onStart: () => void;
}) {
  const people = lobby.members.filter(({ role }) => role === 'PARTICIPANT');
  // Each keeps the color of his place in the order of coming in; shown newest first.
  const newest = people
    .map((person, joined) => ({ ...person, joined }))
    .reverse();
  const seats = lobby.maxParticipants - 1;
  const progress = new Map(
    lobby.participantProgress?.map((item) => [item.userId, item]),
  );
  return (
    <section className="lobby-stage" aria-label="Zaproszenie">
      <div className="lobby-stage-invite lobby-invite">
        <h2 className="lobby-stage-label">Kod zaproszenia</h2>
        <p className="lobby-invite-tiles">
          {/* Read letter by letter: a label on a paragraph is not read at all. */}
          <span className="sr-only">{lobby.joinCode.split('').join(' ')}</span>
          <span className="lobby-code-tiles" aria-hidden="true">
            {lobby.joinCode.split('').map((character, index) => (
              <span className="lobby-code-tile" data-filled="" key={index}>
                {character}
              </span>
            ))}
          </span>
        </p>
        <div className="lobby-stage-copy">
          <CopyButton
            text={lobby.joinCode}
            label="Skopiuj kod"
            done="Kod skopiowany."
            icon="copy"
          />
          <CopyButton
            text={invite}
            label="Skopiuj link"
            done="Link skopiowany."
            icon="send"
          />
        </div>
        <p className="lobby-stage-note">
          Uczestnicy wpiszą kod w „Dołącz kodem” albo otworzą link, który wpisze
          go za nich.
        </p>
      </div>
      <div className="lobby-stage-people">
        <div className="lobby-stage-head">
          <h2>W lobby</h2>
          <span className="lobby-stage-count">
            {people.length} z {seats} {seats === 1 ? 'miejsca' : 'miejsc'}
          </span>
        </div>
        <ArrivalNews people={people} seats={seats} />
        <span className="lobby-stage-meter" aria-hidden="true">
          <span
            style={{
              width: `${Math.min(100, (people.length / Math.max(1, seats)) * 100)}%`,
            }}
          />
        </span>
        {people.length ? (
          /*
           * Everyone in sight (no scroll inside), the newest first: who comes in appears where
           * the eyes are, with a little pop, and the others make room for them smoothly.
           */
          <div
            className="lobby-people"
            role="list"
            aria-label="Uczestnicy w lobby"
          >
            <ListMotion
              ids={newest.map(({ userId }) => userId)}
              enter={arrival}
            >
              {newest.map(({ userId, displayName, joined }) => {
                const number = progress.get(userId)?.studentNumber;
                return (
                  <div
                    key={userId}
                    role="listitem"
                    data-motion-id={userId}
                    className="lobby-person-chip"
                    title={
                      [displayName, number].filter(Boolean).join(' · ') ||
                      undefined
                    }
                  >
                    <Avatar
                      className="lobby-avatar"
                      name={displayName}
                      tone={personTones[joined % personTones.length]}
                    />
                    <span className="lobby-person-chip-name">
                      {displayName ?? `Uczestnik #${userId}`}
                    </span>
                    {number && (
                      <small className="lobby-person-chip-number">
                        {number}
                      </small>
                    )}
                  </div>
                );
              })}
            </ListMotion>
          </div>
        ) : (
          <p className="lobby-people-empty">
            <span className="lobby-people-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Czekamy na pierwsze osoby
          </p>
        )}
        {problem}
        <div className="lobby-stage-start">
          <Button
            className="lobby-room-start"
            onClick={onStart}
            // Nobody to start for: whoever starts by mistake would have an empty session.
            disabled={blocked || !people.length}
            data-waiting={people.length ? undefined : ''}
            loading={starting}
            loadingLabel={startLabel}
          >
            Rozpocznij sesję <Icon name="arrowRight" />
          </Button>
          <p className="lobby-stage-hint">
            {people.length
              ? `Uczestnicy od razu zobaczą zadania i edytor.${people.length < seats ? ' Spóźnieni dołączą tym samym kodem.' : ''}`
              : 'Zaczniesz, gdy dołączy pierwsza osoba.'}
          </p>
          {/* A full lobby handing in every task at the end: the planned maximum. */}
          <LobbyEstimateHint
            className="lobby-stage-hint"
            submissions={seats * lobby.tasks.length}
          />
          {ranking && (
            <p
              className="lobby-stage-ranking"
              data-state={ranking}
              role="status"
            >
              {ranking === 'ready' ? (
                <>
                  <Icon name="check" /> Ranking szybkości gotowy: start nie
                  będzie czekał.
                </>
              ) : (
                <>
                  <span className="lobby-stage-spinner" aria-hidden="true" />
                  Przygotowujemy ranking szybkości w tle…
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Before the start, for a participant: a wait explained (who starts it, what happens then,
 * that nothing needs doing) and not alone (how many wait too): such a wait feels shorter. A
 * participant is not told who the others are (the privacy policy says so), only their number.
 */
function RoomWaiting({
  lobby,
  leaving,
  onLeave,
}: {
  lobby: Lobby;
  leaving: boolean;
  onLeave: () => void;
}) {
  // Without the host and the person looking.
  const others = Math.max(0, lobby.memberCount - 2);
  return (
    <section className="lobby-wait" aria-label="Sesja">
      <span className="lobby-wait-mark" aria-hidden="true">
        <span />
      </span>
      <h2 className="lobby-wait-title">Czekasz na start</h2>
      <p className="lobby-wait-text">
        Prowadzący rozpocznie sesję. Zadania otworzą się wtedy tutaj same, bez
        odświeżania strony.
      </p>
      <p className="lobby-wait-people">
        {others > 0 && (
          <span className="lobby-wait-avatars" aria-hidden="true">
            {Array.from({ length: Math.min(others, 5) }, (_, index) => (
              <span
                key={index}
                className="lobby-avatar"
                data-tone={personTones[(index + 1) % personTones.length]}
              >
                <Icon name="user" />
              </span>
            ))}
          </span>
        )}
        {others
          ? `Czekasz z ${others} ${others === 1 ? 'osobą' : 'osobami'}`
          : 'Na razie nie ma tu nikogo więcej'}
      </p>
      {/* The wrong lobby, or no time after all: out, and the seat is free again. */}
      <button
        type="button"
        className="lobby-quiet-action"
        onClick={onLeave}
        disabled={leaving}
      >
        {leaving ? 'Opuszczanie…' : 'Opuść lobby'}
      </button>
    </section>
  );
}

/** How the participants stand with the tasks: handed in, working, not opened yet. */
function sessionProgress(lobby: Lobby) {
  const people = lobby.members.filter(({ role }) => role === 'PARTICIPANT');
  const progress = new Map(
    lobby.participantProgress?.map((item) => [item.userId, item.tasks]),
  );
  let submitted = 0;
  let working = 0;
  for (const { userId } of people)
    for (const { taskId } of lobby.tasks) {
      const state = progress.get(userId)?.[taskId];
      if (state === 'SUBMITTED') submitted += 1;
      else if (state === 'OPENED') working += 1;
    }
  const total = people.length * lobby.tasks.length;
  return { submitted, working, idle: total - submitted - working, total };
}

/**
 * A running session, at a glance: a ring of the time left with its minutes in the middle (no
 * ticking seconds), when it ends, and how far everyone is: for the host the hand-ins of all
 * (handed in, working, not opened), for a participant their own. Amber in its last five
 * minutes. Ending it early takes a second, specific click: it cannot be undone.
 */
function RoomClock({
  lobby,
  ending,
  onFinish,
  onAddTime,
}: {
  lobby: Lobby;
  ending: boolean;
  onFinish: () => void;
  onAddTime: (minutes: number) => Promise<boolean>;
}) {
  /** What is being asked: to end it now, or how much time to add. */
  const [asking, setAsking] = useState<'end' | 'more'>();
  const [added, setAdded] = useState(0);
  const more = useRef<HTMLButtonElement>(null);
  const question = useId();
  const stop = useRef<HTMLButtonElement>(null);
  const notYet = useRef<HTMLButtonElement>(null);
  const asked = useRef<'end' | 'more'>(undefined);
  // The clicked button goes and others come in its place: the focus goes to the safe answer (the
  // question is read out with it) and, once answered, back to where it came from.
  useEffect(() => {
    if (asking) notYet.current?.focus({ preventScroll: true });
    else if (asked.current)
      (asked.current === 'more' ? more : stop).current?.focus({
        preventScroll: true,
      });
    asked.current = asking;
  }, [asking]);
  const { end, left, minutes, share } = useSessionTime(
    lobby.endsAt,
    lobby.durationMinutes,
  );
  const soon = left !== undefined && left <= 5 * 60_000;
  const host = lobby.role === 'HOST';
  const counts = sessionProgress(lobby);
  const mine = lobby.tasks.filter(({ submitted }) => submitted).length;
  return (
    <section
      className="lobby-clock"
      data-soon={soon ? '' : undefined}
      aria-label="Sesja"
      tabIndex={-1}
      data-stage-focus=""
    >
      <SessionRing minutes={minutes} share={share} />
      <div className="lobby-clock-body">
        <p className="lobby-clock-left">
          {left === undefined
            ? 'Bez limitu czasu'
            : left <= 0
              ? 'Czas minął'
              : left < 60_000
                ? 'Została niecała minuta'
                : `Zostało ${minutes}\u00a0min`}
          {end !== undefined && (
            <span className="lobby-clock-end">koniec o {clockTime(end)}</span>
          )}
        </p>
        {host && counts.total > 0 ? (
          <div className="lobby-clock-progress">
            <span className="lobby-clock-bars" aria-hidden="true">
              <span
                data-part="submitted"
                style={{ flexGrow: counts.submitted }}
              />
              <span data-part="working" style={{ flexGrow: counts.working }} />
              <span data-part="idle" style={{ flexGrow: counts.idle }} />
            </span>
            <p className="lobby-clock-legend">
              <span data-part="submitted">Oddane {counts.submitted}</span>
              <span data-part="working">W trakcie {counts.working}</span>
              <span data-part="idle">Nie otwarte {counts.idle}</span>
            </p>
          </div>
        ) : (
          !host && (
            <p className="lobby-clock-mine">
              Oddane zadania: {mine} z {lobby.tasks.length}
            </p>
          )
        )}
      </div>
      {host && (
        <div
          className="lobby-clock-finish"
          data-confirming={asking ? '' : undefined}
        >
          {asking === 'end' ? (
            <>
              <p id={question}>
                Zakończyć sesję teraz? Kto nie oddał, odda to, co ma w edytorze.
              </p>
              <div className="lobby-clock-finish-actions">
                <button
                  ref={notYet}
                  type="button"
                  className="lobby-clock-cancel"
                  aria-describedby={question}
                  onClick={() => setAsking(undefined)}
                  disabled={ending}
                >
                  Jeszcze nie
                </button>
                <Button
                  className="lobby-clock-confirm"
                  onClick={onFinish}
                  loading={ending}
                  loadingLabel="Kończenie sesji…"
                >
                  Zakończ teraz
                </Button>
              </div>
            </>
          ) : asking === 'more' ? (
            <>
              <p id={question}>Ile minut dodać? Dostaną je wszyscy.</p>
              <div className="lobby-clock-finish-actions">
                <button
                  ref={notYet}
                  type="button"
                  className="lobby-clock-cancel"
                  aria-describedby={question}
                  onClick={() => setAsking(undefined)}
                  disabled={ending}
                >
                  Anuluj
                </button>
                {[5, 10, 15].map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className="lobby-clock-cancel lobby-clock-more"
                    aria-label={`Dodaj ${choice} minut`}
                    disabled={ending}
                    onClick={() =>
                      void onAddTime(choice).then((done) => {
                        if (!done) return;
                        setAdded(choice);
                        setAsking(undefined);
                      })
                    }
                  >
                    +{choice}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <button
                ref={more}
                type="button"
                className="lobby-clock-stop lobby-clock-add"
                onClick={() => setAsking('more')}
              >
                <Icon name="plus" /> Dodaj czas
              </button>
              <button
                ref={stop}
                type="button"
                className="lobby-clock-stop"
                onClick={() => setAsking('end')}
              >
                <Icon name="stop" /> Zakończ sesję
              </button>
            </>
          )}
          <span className="sr-only" role="status">
            {added && end !== undefined
              ? `Dodano ${added} minut. Koniec o ${clockTime(end)}.`
              : ''}
          </span>
        </div>
      )}
    </section>
  );
}

/**
 * One live stream per lobby page. Its version goes to every resource on the page, which
 * reloads when it changes; while the stream is up, polling only backs it up every 30 s.
 * (A parent's effects run after its children's, so the details request goes first.)
 */
export function LiveLobby({ id }: { id: number }) {
  const live = useLobbyEvents(id);
  return <LobbyDetails id={id} live={live} />;
}

function LobbyDetails({ id, live }: { id: number; live: LobbyLive }) {
  const read = useCallback(
    (signal: AbortSignal) => lobbyApi.details(id, signal),
    [id],
  );
  // Asked again right after it has come (the stream's first event) and at every later one.
  // Fetched ahead by the click that led here: the room stands in the page's first picture.
  const [first] = useState(() => peekLobbyAhead(id));
  const ahead = useMemo(
    () =>
      unchangedAsBefore(
        (signal: AbortSignal) => takeLobbyAhead(id) ?? read(signal),
        first,
      ),
    [id, read, first],
  );
  const {
    data: lobby,
    error,
    errorCode,
    refresh,
  } = useLobbyResource(
    ahead,
    lobbyPollMs(2000, live),
    isOpen,
    undefined,
    live.version,
    first,
  );
  useDocumentTitle(lobby?.name);
  const action = useLobbyAction();
  const navigate = useNavigate();
  const session = useSession();
  const [rankingBusy, setRankingBusy] = useState(false);
  // Starting prepares every ranking still missing from the task's saved references.
  const [startStep, setStartStep] = useState('');
  const [rankingProblem, setRankingProblem] = useState<RankingProblem>();
  // The rankings are prepared while the host waits for the people (prepareRankings): the start
  // does not wait for them. Unknown until the first preparation ends.
  const [rankingReady, setRankingReady] = useState<boolean | undefined>(() => {
    // Fetched with the room: without a reference in any task there is nothing to wait for.
    const tasks = peekRankings(id);
    return tasks && !anyRanking(tasks) ? false : undefined;
  });
  /** Tasks with references written in the room and not saved: the start would lose them. */
  const unsavedReferences = useRef(new Set<number>());
  const [losing, setLosing] = useState(false);
  const noteUnsaved = useCallback((taskId: number, waits: boolean) => {
    if (waits) unsavedReferences.current.add(taskId);
    else unsavedReferences.current.delete(taskId);
    if (!unsavedReferences.current.size) setLosing(false);
  }, []);
  // The editor's code got ready while the room is looked at: by whoever may open a task now, and by
  // a participant already while the start is waited for.
  const opensEditor =
    lobby?.status === 'ACTIVE' ||
    (lobby?.status === 'WAITING' && lobby.role !== 'HOST');
  useEffect(() => {
    if (opensEditor)
      return whenSettled(
        () => void prepareWorkspacePage().catch(() => undefined),
      );
  }, [opensEditor]);
  /** The task whose link was clicked: from then on its opening may ask the server for it. */
  const clicked = useRef<number>(undefined);
  const preparesRanking =
    lobby?.role === 'HOST' &&
    lobby.status === 'WAITING' &&
    !!lobby.speedRankingAvailable;
  useEffect(() => {
    if (!preparesRanking) return;
    let current = true;
    let timer = 0;
    let wait = 3000;
    let failed = 0;
    // A preparation that did not go through is asked for again (what the server has done already
    // it only finds ready). The first miss is mostly a dropped connection: nothing is said of it.
    const again = (problem?: RankingProblem) => {
      if (failed++) {
        setRankingReady(false);
        if (problem) setRankingProblem(problem);
      }
      timer = window.setTimeout(ask, wait);
      wait = Math.min(wait * 2, 60_000);
    };
    const ask = () => {
      window.clearTimeout(timer);
      prepareRankings(id).then(
        ({ problem, any }) => {
          if (!current) return;
          if (problem && !problem.lasting) {
            again(problem);
            return;
          }
          failed = 0;
          setRankingReady(!problem && any);
          setRankingProblem(problem);
        },
        () => {
          if (current) again();
        },
      );
    };
    const online = () => {
      if (failed) ask();
    };
    ask();
    window.addEventListener('online', online);
    return () => {
      current = false;
      window.clearTimeout(timer);
      window.removeEventListener('online', online);
    };
  }, [id, preparesRanking]);

  // What went wrong before the session went on is over with it.
  const clearProblem = action.clear;
  const status = lobby?.status;
  useEffect(() => clearProblem(), [clearProblem, status]);
  useFocusKept(action.pending, status);

  async function finishSession() {
    const result = await action.submit((signal) =>
      lobbyApi.changeStatus(id, 'finish', signal).then(() => lobbyAnew(id)),
    );
    if (result) refresh();
  }

  async function addTime(minutes: number) {
    const result = await action.submit((signal) =>
      lobbyApi.addTime(id, minutes, signal).then(() => lobbyAnew(id)),
    );
    if (result) refresh();
    return !!result;
  }

  // Out of this lobby for good: the list opens without it, and Back does not return to its page.
  async function leave() {
    if (await action.submit((signal) => lobbyApi.leaveLobby(id, signal)))
      navigate('/lobbies', { replace: true });
  }
  const removal = useLobbyAction();
  const [removing, setRemoving] = useState(false);
  async function deleteLobby() {
    if (await removal.submit((signal) => lobbyApi.deleteLobby(id, signal)))
      navigate('/lobbies', { replace: true });
  }

  async function startSession(lobby: Lobby) {
    if (unsavedReferences.current.size && !losing) {
      setLosing(true);
      return;
    }
    const startAnyway = rankingProblem !== undefined;
    setRankingProblem(undefined);
    const result = await action.submit(async (signal) => {
      if (lobby.speedRankingAvailable && !startAnyway) {
        // Usually ready already (prepared while waiting); else its end is awaited here.
        setStartStep('Kończymy przygotowanie rankingu…');
        const { problem } = await prepareRankings(id).finally(() =>
          setStartStep(''),
        );
        signal.throwIfAborted();
        if (problem) {
          setRankingProblem(problem);
          setRankingReady(false);
          return undefined;
        }
      }
      await lobbyApi.changeStatus(id, 'start', signal);
      return lobbyAnew(id);
    });
    if (result) refresh();
  }

  const known = knownLobby(
    session.status === 'authenticated' ? session.user.id : null,
    id,
  );

  // Also when it was open here: its host has deleted it meanwhile.
  // Asking again brings a lobby that is not there no closer.
  if (errorCode === 'LOBBY_NOT_FOUND')
    return (
      <PageMessage
        title="Nie ma takiego lobby"
        announce
        actions={
          <>
            <Link className="codelobby-button button--primary" to="/lobbies">
              Moje lobby
            </Link>
            <Link
              className="codelobby-button button--secondary"
              to="/lobbies/join"
            >
              Dołącz kodem
            </Link>
          </>
        }
      >
        Adres jest błędny albo prowadzący usunął to lobby.
      </PageMessage>
    );
  // Nor does it let in one who has not joined: the room's own address is no invitation.
  if (errorCode === 'LOBBY_ACCESS_DENIED')
    return (
      <PageMessage
        title="Nie jesteś w tym lobby"
        announce
        actions={
          <>
            <Link
              className="codelobby-button button--primary"
              to="/lobbies/join"
            >
              Dołącz kodem
            </Link>
            <Link className="codelobby-button button--secondary" to="/lobbies">
              Moje lobby
            </Link>
          </>
        }
      >
        Żeby wejść, dołącz kodem, który poda Ci prowadzący.
      </PageMessage>
    );
  if (!lobby) {
    return (
      <RoomFrame
        lobby={known}
        problem={error && 'Nie udało się otworzyć lobby'}
      >
        {error ? (
          <section className="lobby-page">
            <LoadFailed message={error} onRetry={refresh} />
          </section>
        ) : (
          <RoomPending />
        )}
      </RoomFrame>
    );
  }

  const invite = new URL('/lobbies/join', window.location.origin);
  invite.searchParams.set('code', lobby.joinCode);
  const isHost = lobby.role === 'HOST';
  const finished = lobby.status === 'FINISHED';

  const firstTask = lobby.tasks[0];

  return (
    <RoomFrame lobby={lobby}>
      {lobby.status === 'ACTIVE' && firstTask && (
        <DrawnAhead
          name="task"
          load={async () => {
            const page = await prepareWorkspacePage();
            return page && <page.TaskAhead title={firstTask.title} />;
          }}
        />
      )}
      <section className="lobby-page lobby-room" aria-labelledby="lobby-title">
        {error && <Alert title={error} variant="error" announce />}
        {action.error && (
          <Alert title={action.error} variant="error" announce />
        )}
        {lobby.status === 'WAITING' && isHost && (
          <RoomStage
            lobby={lobby}
            invite={invite.href}
            starting={action.pending}
            startLabel={startStep || 'Uruchamianie sesji…'}
            blocked={rankingBusy}
            ranking={
              !preparesRanking || rankingProblem
                ? undefined
                : rankingReady
                  ? 'ready'
                  : rankingReady === undefined
                    ? 'preparing'
                    : undefined
            }
            onStart={() => void startSession(lobby)}
            problem={
              // Each stands for itself: the next click agrees to all that is read here.
              (losing || rankingProblem) && (
                <>
                  {losing && (
                    <Alert
                      title="Masz niezapisane wzorce"
                      variant="error"
                      announce
                    >
                      Kliknij „Zapisz wzorce” w części „Ranking szybkości” albo
                      rozpocznij sesję jeszcze raz, żeby zacząć bez nich. Po
                      starcie nie da się ich dodać.
                    </Alert>
                  )}
                  {rankingProblem && (
                    <Alert
                      title={`Ranking zadania „${rankingProblem.title}” nie jest gotowy`}
                      variant="error"
                      announce
                    >
                      {rankingProblem.message}{' '}
                      {rankingProblem.lasting
                        ? 'Popraw zadanie w „Moje zadania” i utwórz nowe lobby, bo to ma własną kopię zadania. Możesz też rozpocząć sesję bez tego rankingu.'
                        : 'Ponawiamy próbę w tle. Możesz też rozpocząć sesję bez brakujących rankingów.'}
                    </Alert>
                  )}
                </>
              )
            }
          />
        )}
        {lobby.status === 'WAITING' && !isHost && (
          <RoomWaiting
            lobby={lobby}
            leaving={action.pending}
            onLeave={() => void leave()}
          />
        )}
        {lobby.status === 'ACTIVE' && (
          <RoomClock
            lobby={lobby}
            ending={action.pending}
            onFinish={() => void finishSession()}
            onAddTime={addTime}
          />
        )}
        {lobby.status === 'CLOSED' && (
          <p className="lobby-room-closed" role="status">
            <Icon name="lock" /> Lobby jest zamknięte. Zadania tej sesji zostają
            do wglądu.
          </p>
        )}
        {finished && (
          <LobbyResults lobby={lobby} onLobby={refresh} live={live} />
        )}
        {/* After the session the host has every task in the results above: no list again. */}
        {!(finished && isHost) && (
          <section
            id="zadania-lobby"
            className="lobby-card lobby-task-section"
            aria-labelledby="lobby-tasks-heading"
          >
            <header className="lobby-card-header">
              <h2 id="lobby-tasks-heading">Zadania</h2>
              <p>
                {lobby.status === 'WAITING'
                  ? isHost
                    ? 'W tej kolejności uczestnicy zobaczą je po starcie.'
                    : 'Otworzą się po starcie, w tej kolejności.'
                  : lobby.status === 'ACTIVE'
                    ? isHost
                      ? 'Uczestnicy pracują nad nimi w edytorze.'
                      : lobby.tasks.every(({ submitted }) => submitted)
                        ? 'Wszystko oddane. Wyniki pojawią się tutaj, gdy prowadzący je udostępni.'
                        : 'Wybierz zadanie: otworzy się w edytorze.'
                    : lobby.resultsPublished
                      ? 'Twoje wyniki. Kliknij zadanie, żeby zobaczyć kod i testy.'
                      : 'Zadania tej sesji.'}
              </p>
              {isHost && lobby.status === 'ACTIVE' && (
                <GradingQueueHint className="lobby-queue-hint" />
              )}
            </header>
            <ol className="lobby-link-list lobby-card-body">
              {lobby.tasks.map(
                ({ taskId, title, position, submitted, ownSubmissionId }) => (
                  <li key={taskId} data-tone={taskTone(position)}>
                    {submitted ? (
                      ownSubmissionId && lobby.resultsPublished ? (
                        <GradedSolution
                          lobbyId={id}
                          submissionId={ownSubmissionId}
                          number={position + 1}
                          title={title}
                          live={live}
                        />
                      ) : ownSubmissionId && finished ? (
                        <OwnSolution
                          lobbyId={id}
                          submissionId={ownSubmissionId}
                          number={position + 1}
                          title={title}
                        />
                      ) : (
                        <span className="lobby-task-title">
                          <span
                            className="lobby-task-number"
                            aria-hidden="true"
                          >
                            {position + 1}
                          </span>
                          <span className="lobby-task-line">
                            <span>{title}</span>
                            <span className="lobby-submission-status">
                              <Icon name="checkCircle" /> Oddane
                            </span>
                          </span>
                        </span>
                      )
                    ) : lobby.status === 'ACTIVE' ? (
                      <TransitionLink
                        className="lobby-entry-link"
                        to={`/lobbies/${id}/tasks/${taskId}`}
                        // The editor's code as the pointer comes; the task only at the click.
                        ahead={() =>
                          clicked.current === taskId
                            ? fetchWorkspaceAhead(id, taskId)
                            : loadLobbyWorkspacePage()
                        }
                        onClick={(event) => {
                          // Not a click into a new tab or a download: nothing opens here then.
                          if (!isPlainClick(event)) return;
                          clicked.current = taskId;
                          // For the editor's page: who opens it is known there at once.
                          void keepLobbyAhead(lobby);
                        }}
                      >
                        <span className="lobby-task-number" aria-hidden="true">
                          {position + 1}
                        </span>
                        <strong className="lobby-task-name">{title}</strong>
                        {/* What opening it leads to, in words, as on „Moje lobby”. */}
                        <span className="lobby-row-go">
                          <span className="lobby-row-go-words">
                            Otwórz edytor
                          </span>
                          <Icon name="arrowRight" />
                        </span>
                      </TransitionLink>
                    ) : (
                      <span className="lobby-task-title">
                        <span className="lobby-task-number" aria-hidden="true">
                          {position + 1}
                        </span>
                        {finished && !isHost ? (
                          <span className="lobby-task-line">
                            <span>{title}</span>
                            <span className="lobby-submission-status" data-none>
                              Nie oddane
                            </span>
                          </span>
                        ) : (
                          title
                        )}
                      </span>
                    )}
                  </li>
                ),
              )}
            </ol>
          </section>
        )}
        {lobby.speedRankingAvailable && lobby.status === 'WAITING' && (
          <LobbySpeedRankings
            key={lobby.status}
            lobbyId={id}
            preparing={lobby.status === 'WAITING'}
            onPrepare={(busy, saved) => {
              setRankingBusy(busy);
              // One more ranking there is (the others, when they are still being prepared, go on).
              if (saved)
                setRankingReady((ready) =>
                  ready === undefined ? ready : true,
                );
            }}
            onUnsaved={noteUnsaved}
            problem={rankingProblem}
            viewerId={
              session.status === 'authenticated' ? session.user.id : undefined
            }
            canManage={isHost}
            members={isHost ? lobby.members : undefined}
            published={lobby.resultsPublished}
            live={live}
          />
        )}
        {isHost && lobby.status === 'WAITING' && (
          <div className="lobby-remove">
            <button
              type="button"
              className="lobby-quiet-action"
              onClick={() => setRemoving(true)}
            >
              Usuń lobby
            </button>
            <ConfirmDialog
              open={removing}
              title="Usunąć to lobby?"
              keep="Anuluj"
              go="Usuń lobby"
              danger
              busy={removal.pending}
              busyLabel="Usuwanie…"
              problem={removal.error}
              onKeep={() => setRemoving(false)}
              onGo={() => void deleteLobby()}
            >
              Kod zaproszenia przestanie działać. Zadania zostaną w „Moich
              zadaniach”.
            </ConfirmDialog>
          </div>
        )}
        {/* After the session everyone is in the results, once: no second list of the same people. */}
        {isHost && lobby.status === 'ACTIVE' && (
          <LobbyParticipantProgress lobby={lobby} />
        )}
      </section>
    </RoomFrame>
  );
}

/**
 * While the lobby is on its way: an empty place marked busy and the spinner only when the wait
 * gets long, so a quick answer shows no flash of it.
 */
function RoomPending() {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), 400);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="lobby-room-pending" aria-busy="true">
      {late && <LoadingIndicator label="Ładowanie lobby…" />}
    </div>
  );
}

/** One's own solution after the session: the row opens the code with its tests, read-only. */
function OwnSolution({
  lobbyId,
  submissionId,
  number,
  title,
  grade,
}: {
  lobbyId: number;
  submissionId: number;
  number: number;
  title: string;
  grade?: SubmissionGrade;
}) {
  const tone = grade && gradeTone(grade);
  return (
    <TransitionLink
      className="lobby-entry-link"
      to={`/lobbies/${lobbyId}/submissions/${submissionId}`}
      ahead={loadSubmissionReviewPage}
    >
      <span className="lobby-task-number" aria-hidden="true">
        {number}
      </span>
      <strong className="lobby-task-name">{title}</strong>
      <span className="lobby-row-go">
        <span className="lobby-submission-status" data-grade={tone}>
          {(!tone || tone === 'passed') && <Icon name="checkCircle" />}
          {grade ? gradeVerdict(grade) : 'Oddane'}
        </span>
        <span className="lobby-row-go-words">Zobacz kod</span>
        <Icon name="arrowRight" />
      </span>
    </TransitionLink>
  );
}

/** With its verdict, once the host has shared the results: asked for at once, not after a click. */
function GradedSolution({
  live,
  ...solution
}: {
  lobbyId: number;
  submissionId: number;
  number: number;
  title: string;
  live: LobbyLive;
}) {
  const { data: grade } = useSubmissionGrade(
    solution.lobbyId,
    solution.submissionId,
    live,
  );
  return <OwnSolution {...solution} grade={grade} />;
}
