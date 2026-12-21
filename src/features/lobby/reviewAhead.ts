import { ApiError } from '../../shared/api/http';
import { breath } from '../workspace/breath';
import { editorCodeAhead } from '../workspace/editorCodeAhead';
import {
  loadEditorForPage,
  loadJavaEditor,
} from '../workspace/javaEditorAhead';
import {
  lobbyApi,
  type Lobby,
  type LobbySubmission,
  type LobbySummary,
  type SpeedRanking,
  type SubmissionGrade,
} from './lobbyApi';
import { fetchCapacityAhead } from './useCapacity';
import type * as SubmissionReviewModule from './SubmissionReviewPage';

/**
 * What the way from a lobby's results into one solution and back needs, got ready before the
 * click: the page's code, the solution, and on the way back the results. So the row opens into
 * the solution (reviewMorph) with everything in it, not into a loading screen.
 */

/** The host's look at a solution once its module has come; a live binding for App. */
export let submissionReviewModule: typeof SubmissionReviewModule | undefined;

/**
 * The editor's code first, in its pieces (editorCode), then the page built on it. `waited`: someone
 * waits for the page, so what the first editor sets up is done on the way too (loadEditorForPage).
 */
function load(waited: boolean) {
  return (waited ? loadEditorForPage() : loadJavaEditor().then(breath))
    .then(() => import('./SubmissionReviewPage'))
    .then((module) => {
      submissionReviewModule = module;
      return module;
    });
}

export function loadSubmissionReviewPage() {
  return load(true);
}

let prepared: ReturnType<typeof load> | undefined;

/**
 * The solution's page and the code editor, got ready in the results' free moments. Answers with the page as soon
 * as its code is here; the editor is warmed up behind it.
 */
export function prepareReviewPage() {
  return (prepared ??= editorCodeAhead()
    .then(() => load(false))
    .then(
      (page) => {
        // Called from a free moment of the results: no long wait of its own on top.
        void import('../workspace/warmJavaEditor').then(
          (warm) => warm.warmJavaEditor(200),
          () => undefined,
        );
        return page;
      },
      (failure: unknown) => {
        prepared = undefined;
        throw failure;
      },
    ));
}

/** How long an answer still on its way is waited for before it is asked for anew. */
const onItsWayMs = 20_000;

/**
 * Things fetched ahead, each used for a moment only (`fresh`), so never an old version. The moment
 * counts from when the answer came (on a slow connection the asking alone may take as long), and
 * one still on its way is waited for, not asked for a second time.
 */
export function aheadOf<T>(fresh: number) {
  type Entry = { value: Promise<T>; at: number; got?: T; here?: boolean };
  const kept = new Map<number, Entry>();
  const usable = ({ at, here }: Entry, span: number) =>
    performance.now() - at < (here ? span : Math.max(span, onItsWayMs));
  return {
    fetch(id: number, load: () => Promise<T>) {
      const known = kept.get(id);
      if (known && usable(known, fresh)) return known.value;
      for (const [other, entry] of kept)
        if (!usable(entry, 2 * fresh)) kept.delete(other);
      const entry: Entry = { value: load(), at: performance.now() };
      kept.set(id, entry);
      entry.value.then(
        (got) => {
          entry.got = got;
          entry.here = true;
          entry.at = performance.now();
        },
        // A failure shows when the page asks for it (it asks again then).
        () => {
          if (kept.get(id) === entry) kept.delete(id);
        },
      );
      return entry.value;
    },
    /**
     * What has already come, for a page's first picture: it then opens whole, not on a loading
     * line. The page still takes it (take) as its first answer, the very same object.
     */
    peek(id: number) {
      const known = kept.get(id);
      return known?.here && usable(known, 2 * fresh) ? known.got : undefined;
    },
    /** What is kept has just become an old version (the person changed it): gone at once. */
    drop(id: number) {
      kept.delete(id);
    },
    clear() {
      kept.clear();
    },
    /** For the page just opened: a click may have waited a moment for it (thus twice as long). */
    take(id: number) {
      const known = kept.get(id);
      if (!known || !usable(known, 2 * fresh)) return undefined;
      // Not at once: while developing, React asks twice as the page starts.
      window.setTimeout(() => {
        if (kept.get(id) === known) kept.delete(id);
      });
      return known.value;
    },
  };
}

/** A solution with its grade (test by test); null when it was never graded. */
export type Shown = {
  review: Awaited<ReturnType<typeof lobbyApi.submissionReview>>;
  grade: SubmissionGrade | null;
};

/** What the page of a solution shows around it: the lobby, its solutions, its rankings. */
export type ReviewBase = {
  lobby: Lobby;
  submissions: LobbySubmission[];
  rankings: SpeedRanking[];
};

const reviews = aheadOf<Shown>(15_000);
const bases = aheadOf<ReviewBase>(4000);

async function requestReview(lobbyId: number, id: number): Promise<Shown> {
  const { signal } = new AbortController();
  const [review, grade] = await Promise.all([
    lobbyApi.submissionReview(lobbyId, id, signal),
    lobbyApi.submissionGrade(lobbyId, id, signal).catch((failure) => {
      // A solution never graded has no grade at all (an empty answer).
      // Nor is it known yet to its author, until the host shares the results.
      if (
        failure instanceof ApiError &&
        ['INVALID_RESPONSE', 'RESULTS_NOT_PUBLISHED'].includes(failure.code)
      )
        return null;
      throw failure;
    }),
  ]);
  return { review, grade };
}

/** The solution fetched ahead, or asked for now. */
export function readReview(lobbyId: number, id: number) {
  return reviews.take(id) ?? requestReview(lobbyId, id);
}

/** From the results: everything the page of this solution needs, the results' own data included. */
export function fetchReviewAhead(base: ReviewBase, id: number) {
  const lobbyId = base.lobby.id;
  return Promise.all([
    loadSubmissionReviewPage(),
    bases.fetch(lobbyId, () => Promise.resolve(base)),
    reviews.fetch(id, () => requestReview(lobbyId, id)),
  ]);
}

/** The solution seen last, for the browser's back to the results (its entry knows an older one). */
let seen: { lobbyId: number; id: number } | undefined;

export function noteReviewSeen(lobbyId: number, id: number) {
  seen = { lobbyId, id };
}

export function reviewSeen(lobbyId: number) {
  return seen?.lobbyId === lobbyId ? seen.id : undefined;
}

/** Come back to: another way back to the results, later on, opens them at their top. */
export function forgetReviewSeen() {
  seen = undefined;
}

export function takeReviewBase(lobbyId: number) {
  return bases.take(lobbyId);
}

export type GradedSubmission = LobbySubmission & { grade: SubmissionGrade };

const lobbies = aheadOf<Lobby>(4000);
const graded = aheadOf<GradedSubmission[]>(4000);
const rankings = aheadOf<SpeedRanking[]>(4000);
/**
 * A lobby's grades as the server lists them. „Moje lobby” asks for them twice within a moment: to
 * say whether the tests still run, and to have the results ready for the lobby's page. One answer
 * serves both.
 */
const gradesListed =
  aheadOf<Awaited<ReturnType<typeof lobbyApi.lobbyGrades>>>(4000);

/** The lobby's grades, the ones asked for a moment ago if there are such (not for a page's own read). */
export function gradesAhead(id: number) {
  return gradesListed.fetch(id, () =>
    lobbyApi.lobbyGrades(id, new AbortController().signal),
  );
}

/** Its speed rankings, the same way. */
export function rankingsAhead(id: number) {
  return rankings.fetch(id, () =>
    lobbyApi.speedRankings(id, new AbortController().signal),
  );
}

async function requestGraded(id: number, signal: AbortSignal, ahead = false) {
  const [submissions, grades] = await Promise.all([
    lobbyApi.submissions(id, signal),
    ahead ? gradesAhead(id) : lobbyApi.lobbyGrades(id, signal),
  ]);
  const byId = new Map(
    grades.map(({ submissionId, grade }) => [submissionId, grade]),
  );
  return submissions.map((submission): GradedSubmission => ({
    ...submission,
    grade: byId.get(submission.id) ?? { state: 'QUEUED' },
  }));
}

/** Every solution of the lobby with its grade, fetched ahead or asked for now. */
export function readGraded(id: number, signal: AbortSignal) {
  return graded.take(id) ?? requestGraded(id, signal);
}

export function readRankings(id: number, signal: AbortSignal) {
  return rankings.take(id) ?? lobbyApi.speedRankings(id, signal);
}

/** One lobby, got a moment before its page may be opened. */
export function fetchLobbyAhead(id: number) {
  return lobbies.fetch(id, () =>
    lobbyApi.details(id, new AbortController().signal),
  );
}

/** A lobby just answered with (joined by its code): its page opens with it. */
export function keepLobbyAhead(lobby: Lobby) {
  return lobbies.fetch(lobby.id, () => Promise.resolve(lobby));
}

/** The lobby fetched ahead (from „Moje lobby”, or for the way back to its results), if fresh. */
export function takeLobbyAhead(id: number) {
  return lobbies.take(id);
}

/** What of it has already come, for the first picture of its page (see aheadOf's peek). */
export const peekLobbyAhead = (id: number) => lobbies.peek(id);
/** The lobby has just been changed from here (a solution handed in): its page asks for it anew. */
export const dropLobbyAhead = (id: number) => lobbies.drop(id);
export const peekGraded = (id: number) => graded.peek(id);
export const peekRankings = (id: number) => rankings.peek(id);

/**
 * From „Moje lobby”: the lobby and, once it is over, its results, so the row opens into the whole
 * page at once. Results that did not come are asked for by the page itself.
 */
export function fetchRoomAhead(item: LobbySummary) {
  const { id, status, resultsPublished } = item;
  const { signal } = new AbortController();
  const host = item.role === 'HOST';
  const results: Promise<unknown>[] = [];
  if (status === 'FINISHED' && host)
    results.push(graded.fetch(id, () => requestGraded(id, signal, true)));
  if (status === 'FINISHED' && (host || resultsPublished))
    results.push(rankings.fetch(id, () => lobbyApi.speedRankings(id, signal)));
  // The host's room says how long the grading will take.
  if (host && status !== 'FINISHED') results.push(fetchCapacityAhead());
  const lobby = fetchLobbyAhead(id);
  // Before the session its rankings (their references) stand on the page too.
  if (status === 'WAITING')
    results.push(
      lobby.then(({ speedRankingAvailable }) =>
        speedRankingAvailable
          ? rankings.fetch(id, () => lobbyApi.speedRankings(id, signal))
          : undefined,
      ),
    );
  return Promise.all([lobby, Promise.allSettled(results)]);
}

/** How long a button pressed stays busy for the page to have what came of it (ms). */
const anewMs = 3000;
export const inTime = (answers: Promise<unknown>) =>
  Promise.race([
    answers.then(
      () => true,
      () => true,
    ),
    new Promise<true>((resolve) => setTimeout(() => resolve(true), anewMs)),
  ]);

/**
 * The lobby has just been changed from its own page: fetched anew before the pressed button rests,
 * so the page changes with it. Otherwise the button would be there for a moment more, active, over
 * something already done. Always true (an answer that did not come, the page asks for itself).
 */
export function lobbyAnew(id: number) {
  lobbies.drop(id);
  return inTime(fetchLobbyAhead(id));
}

/** The same with its results: they are being made, or made again. */
export function resultsAnew(id: number) {
  lobbies.drop(id);
  graded.drop(id);
  rankings.drop(id);
  // Every solution is graded anew too.
  bases.drop(id);
  reviews.clear();
  return inTime(fetchResultsAhead(id));
}

/** From a solution: the lobby with its results, so the way back finds them in their place. */
export function fetchResultsAhead(id: number) {
  const { signal } = new AbortController();
  return Promise.all([
    fetchLobbyAhead(id),
    graded.fetch(id, () => requestGraded(id, signal)),
    rankings.fetch(id, () => lobbyApi.speedRankings(id, signal)),
  ]);
}
