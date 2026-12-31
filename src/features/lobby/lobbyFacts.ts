import { serverTime } from '../../shared/api/serverClock';
import { useEffect, useSyncExternalStore } from 'react';
import { session } from '../auth/session';
import { lobbyApi, type Lobby, type LobbySummary } from './lobbyApi';
import { gradePending, measuring } from './gradeText';
import { fetchLobbyAhead, gradesAhead, rankingsAhead } from './reviewAhead';

/**
 * What „Moje lobby” says of a session besides its summary: when it was, how many people came, how
 * far they are, its code, and once the results are shared, the viewer's own. The list's answer does
 * not have it, so it is read from the lobbies themselves, a few at a time; of a session that is
 * over only once, unless something of it can still change.
 */
export type LobbyFacts = Pick<
  Lobby,
  | 'startedAt'
  | 'endsAt'
  | 'durationMinutes'
  | 'memberCount'
  | 'joinCode'
  | 'evaluationRequested'
> & {
  /** How many tasks there are, and how many of them the viewer has handed in. */
  tasks: number;
  own: number;
  /** For the host: people with every task handed in, and whether anyone handed in anything. */
  complete: number;
  handedIn: boolean;
  /** For the host: the tests or the measuring they started still go on, so nothing can be shared. */
  testing?: boolean;
  /** A participant's own result, once shared. The place only where there is one ranking. */
  result?: { passed: number; total: number; place?: number };
};

type Known = {
  /** Whose view it is: another account signed in later in this tab never gets it. */
  user: number | undefined;
  facts: LobbyFacts;
  /** Nothing of it changes any more, as long as its results are shared, or are not. */
  final: boolean;
  shared: boolean;
};

const known = new Map<number, Known>();
const listeners = new Set<() => void>();

const viewer = () => session.getCurrentUser()?.id;

function knownOf(id: number) {
  const entry = known.get(id);
  return entry && entry.user === viewer() ? entry : undefined;
}

function remember(id: number, entry: Known) {
  // The same as before is no news: the row is left as it is.
  const before = knownOf(id);
  if (before && JSON.stringify(before.facts) === JSON.stringify(entry.facts))
    entry.facts = before.facts;
  known.set(id, entry);
  listeners.forEach((listener) => listener());
}

const atOnce = 3;
let running = 0;
const queue: (() => void)[] = [];

async function inTurn<T>(task: () => Promise<T>) {
  if (running < atOnce) running += 1;
  else await new Promise<void>((resolve) => queue.push(resolve));
  try {
    return await task();
  } finally {
    // The place goes to the next one waiting, or is free again.
    const next = queue.shift();
    if (next) next();
    else running -= 1;
  }
}

function factsOf(lobby: Lobby): LobbyFacts {
  const people = new Set(
    lobby.members.flatMap(({ role, userId }) =>
      role === 'PARTICIPANT' ? [userId] : [],
    ),
  );
  const handedIn = (lobby.participantProgress ?? [])
    .filter(({ userId }) => people.has(userId))
    .map(
      ({ tasks }) =>
        lobby.tasks.filter(({ taskId }) => tasks[taskId] === 'SUBMITTED')
          .length,
    );
  return {
    startedAt: lobby.startedAt,
    endsAt: lobby.endsAt,
    durationMinutes: lobby.durationMinutes,
    memberCount: lobby.memberCount,
    joinCode: lobby.joinCode,
    evaluationRequested: lobby.evaluationRequested,
    tasks: lobby.tasks.length,
    own: lobby.tasks.filter(({ submitted }) => submitted).length,
    complete: handedIn.filter(
      (count) => count > 0 && count === lobby.tasks.length,
    ).length,
    handedIn: handedIn.some((count) => count > 0),
  };
}

/**
 * Whether what „Uruchom testy” started still goes on (the lobby itself only says it was pressed).
 * Unless asked `anew`, from what was fetched a moment ago for the lobby's page, if anything was:
 * the list asked for the same grades and rankings twice.
 */
async function stillTesting(id: number, anew: boolean) {
  const { signal } = new AbortController();
  const [grades, rankings] = await Promise.all([
    anew ? lobbyApi.lobbyGrades(id, signal) : gradesAhead(id),
    // A lobby may have no ranking at all.
    (anew ? lobbyApi.speedRankings(id, signal) : rankingsAhead(id)).catch(
      () => [],
    ),
  ]);
  return (
    grades.some(({ grade }) => gradePending(grade)) ||
    rankings.some(({ status }) => measuring.includes(status))
  );
}

/** The viewer's own result of a session whose results are shared; none if nothing was handed in. */
async function ownResult(lobby: Lobby): Promise<LobbyFacts['result']> {
  const { signal } = new AbortController();
  const own = lobby.tasks.flatMap(({ ownSubmissionId }) =>
    ownSubmissionId === undefined ? [] : [ownSubmissionId],
  );
  if (!own.length) return undefined;
  const [grades, rankings] = await Promise.all([
    Promise.all(
      own.map((id) => lobbyApi.submissionGrade(lobby.id, id, signal)),
    ),
    // A lobby may have no ranking at all.
    lobbyApi.speedRankings(lobby.id, signal).catch(() => []),
  ]);
  let passed = 0;
  let total = 0;
  for (const grade of grades) {
    if (grade.state !== 'FINISHED') return undefined;
    passed += grade.publicTests.passed + grade.hiddenTests.passed;
    total += grade.publicTests.total + grade.hiddenTests.total;
  }
  if (!total) return undefined;
  const place =
    lobby.tasks.length === 1
      ? rankings[0]?.entries.find(({ mine }) => mine)?.bestRank
      : undefined;
  return { passed, total, ...(place !== undefined && { place }) };
}

/** Lobbies just over to be read once more in a moment. */
const lookingAgain = new Set<number>();

/** Reads on their way: a row asking a moment after its list did joins the list's own read. */
const reading = new Map<string, Promise<void>>();

/** `anew`: asked of the server now, not taken from what was fetched a moment ago. */
function readFacts(item: LobbySummary, anew = false): Promise<void> {
  const { id, resultsPublished: shared } = item;
  const before = knownOf(id);
  if (before?.final && before.shared === shared) return Promise.resolve();
  const user = viewer();
  const key = `${user}:${id}:${item.status}:${shared}`;
  const going = anew ? undefined : reading.get(key);
  if (going) return going;
  const read = inTurn(async () => {
    const ask = () => lobbyApi.details(id, new AbortController().signal);
    let lobby = await (anew ? ask() : fetchLobbyAhead(id));
    // Fetched a moment before the list said more (it is over, its results are out): once again.
    if (
      !anew &&
      (lobby.status !== item.status || lobby.resultsPublished !== shared)
    )
      lobby = await ask();
    if (viewer() !== user) return;
    const over = lobby.status === 'FINISHED' || lobby.status === 'CLOSED';
    const facts = factsOf(lobby);
    if (
      lobby.role === 'HOST' &&
      lobby.status === 'FINISHED' &&
      lobby.evaluationRequested &&
      !lobby.resultsPublished
    ) {
      facts.testing = await stillTesting(id, anew).catch(() => false);
      if (viewer() !== user) return;
    }
    // The host still has the tests to run and the results to share.
    const settled =
      over && (lobby.role !== 'HOST' || shared || lobby.status === 'CLOSED');
    const withResult =
      lobby.role === 'PARTICIPANT' &&
      lobby.status === 'FINISHED' &&
      lobby.resultsPublished;
    // Read in the moment between the end of the time and the handing in of everyone's work: what
    // it says of that is not the last word, so it is read again until that moment is over.
    const handingIn =
      lobby.status === 'FINISHED' &&
      !(lobby.role === 'HOST' ? facts.handedIn : facts.own >= facts.tasks) &&
      !!lobby.endsAt &&
      Math.abs((serverTime() ?? Date.now()) - Date.parse(lobby.endsAt)) <
        10_000;
    remember(id, {
      user,
      facts: { ...facts, result: before?.facts.result },
      final: settled && !withResult && !handingIn,
      shared,
    });
    if (handingIn && !lookingAgain.has(id)) {
      lookingAgain.add(id);
      setTimeout(() => {
        lookingAgain.delete(id);
        void readFacts(item, true).catch(() => {});
      }, 2500);
    }
    if (!withResult) return;
    const result = await ownResult(lobby);
    if (viewer() === user)
      remember(id, { user, facts: { ...facts, result }, final: true, shared });
  });
  if (!anew) {
    reading.set(key, read);
    const done = () => {
      if (reading.get(key) === read) reading.delete(key);
    };
    read.then(done, done);
  }
  return read;
}

/** The longest a list waits for them, to come up whole; later ones fade in in their place. */
const waitMs = 200;

export function factsInTime(items: LobbySummary[], anew = false) {
  return Promise.race([
    Promise.allSettled(items.map((item) => readFacts(item, anew))),
    new Promise((resolve) => setTimeout(resolve, waitMs)),
  ]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** None until they come, or when they could not be read: the row does without them. */
export function useLobbyFacts(item: LobbySummary) {
  useEffect(() => {
    readFacts(item).catch(() => {});
  }, [item]);
  return useSyncExternalStore(subscribe, () => knownOf(item.id)?.facts);
}
