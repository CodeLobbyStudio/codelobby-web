import { session } from '../auth/session';
import { ApiError, getJson, isRecord } from '../../shared/api/http';
import { onceNeeded } from '../../shared/onceNeeded';

/** How fast the server grades submissions right now (GET /capacity). */
export type Capacity = {
  /** Grading engine workers that grade in parallel. */
  workers: number;
  /** The average engine time of one grade, in worker-seconds. */
  secondsPerGrade: number;
  /** False until a grade has been measured: secondsPerGrade is then a default estimate. */
  measured: boolean;
  /** workers * 60 / secondsPerGrade. */
  gradesPerMinute: number;
  /** Grades waiting or running on the whole server. */
  queuedGrades: number;
  /** queuedGrades / gradesPerMinute. */
  queueMinutes: number;
  /** The part of all workers' time „Uruchom” used in the last five minutes (0–1). */
  interactiveShare?: number;
};

function invalidResponse(): never {
  throw new ApiError('INVALID_RESPONSE');
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : invalidResponse();
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : invalidResponse();
}

function positive(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : invalidResponse();
}

function nonNegative(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : invalidResponse();
}

function flag(value: unknown): boolean {
  return typeof value === 'boolean' ? value : invalidResponse();
}

export function readCapacity(value: unknown): Capacity {
  const data = record(value);
  const workers = count(data.workers);
  if (workers === 0) return invalidResponse();
  return {
    workers,
    secondsPerGrade: positive(data.secondsPerGrade),
    measured: flag(data.measured),
    gradesPerMinute: positive(data.gradesPerMinute),
    queuedGrades: count(data.queuedGrades),
    queueMinutes: nonNegative(data.queueMinutes),
    // Older servers do not report it: then nothing is known to take workers from grading.
    interactiveShare:
      data.interactiveShare === undefined
        ? 0
        : Math.min(1, nonNegative(data.interactiveShare)),
  };
}

export const capacityApi = {
  /** Public: with the session's token when there is one, and without it as well. */
  read: async (signal?: AbortSignal) =>
    readCapacity(
      await getJson(
        '/capacity',
        (await session.freshToken()) ?? undefined,
        signal,
      ),
    ),
};

/**
 * Minutes until the grades of `submissions` new submissions are done: they wait for
 * everything already queued on the server, then all workers grade them in parallel.
 */
export function gradingEstimate(
  capacity: Pick<Capacity, 'queuedGrades' | 'gradesPerMinute'>,
  submissions: number,
) {
  return (capacity.queuedGrades + submissions) / capacity.gradesPerMinute;
}

/** „poniżej minuty”, „ok. 4 min”, „ok. 1 h 5 min”: whole minutes, rounded up. */
export function formatMinutes(minutes: number) {
  if (minutes < 1) return 'poniżej minuty';
  // A hair of tolerance, so that 3.0000000000000004 stays 3 minutes.
  const total = Math.ceil(minutes - 1e-9);
  if (total < 60) return `ok. ${total} min`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `ok. ${hours} h ${rest} min` : `ok. ${hours} h`;
}

const pluralRules = onceNeeded(() => new Intl.PluralRules('pl'));

type Forms = readonly [one: string, few: string, many: string];

/** A whole count with its Polish form: „1 rozwiązanie”, „3 rozwiązania”, „5 rozwiązań”. */
export function polishCount(value: number, [one, few, many]: Forms) {
  const rule = pluralRules().select(value);
  return `${value} ${rule === 'one' ? one : rule === 'few' ? few : many}`;
}

const participantForms: Forms = ['uczestnik', 'uczestników', 'uczestników'];
const taskForms: Forms = ['zadanie', 'zadania', 'zadań'];
const gradeForms: Forms = ['ocena', 'oceny', 'ocen'];
const solutionForms: Forms = ['rozwiązanie', 'rozwiązania', 'rozwiązań'];

/** The server's grading speed: „ok. 38 rozwiązań”, or „ok. 38” without the noun. */
function gradingRate({ gradesPerMinute }: Capacity, noun = true) {
  if (gradesPerMinute < 1)
    return noun ? 'mniej niż jedno rozwiązanie' : 'mniej niż jedno';
  const rounded = Math.round(gradesPerMinute);
  return `ok. ${noun ? polishCount(rounded, solutionForms) : rounded}`;
}

/**
 * Minutes the speed ranking of one task takes, as a range. Every measured round runs each
 * program alone (the participants', each different one once, and the reference as a control), up to
 * 24 rounds. Measured on the rented server (netcup RS 1000, 2026-12-30): one run takes 1.3 s with a
 * single large test and 2.2 s with 108 tests, 20 of them large, most of it the engine's own work
 * around the program. So 24 rounds are 0.5–0.9 min per program; 11 different solutions took 12.5 min.
 */
function rankingMinutes(participants: number): [number, number] {
  const programs = participants + 3;
  return [0.5 * programs, 0.9 * programs];
}

/** Tests of every hand-in, never less than a minute: results are polled and checked as well. */
function testMinutes(capacity: Capacity, submissions: number) {
  return Math.max(1, gradingEstimate(capacity, submissions));
}

/**
 * The line under the seats and the session time of „Utwórz lobby”: when the results, the speed
 * ranking included, are ready after the host's „Uruchom testy”. Every participant hands in every
 * task at the end, after what the server already has queued; the rankings of the tasks run one by
 * one.
 */
export function sessionResultsText(
  capacity: Capacity,
  participants: number,
  tasks: number,
) {
  const { low, high, tests, guess } = sessionResultsParts(
    capacity,
    participants,
    tasks,
  );
  const range = low === high ? `${high}` : `${low}–${high}`;
  return (
    `Wyniki będą gotowe ok. ${range} min po uruchomieniu testów: ` +
    `najpierw testy ok. ${tests} min, potem ranking szybkości.` +
    (guess ? ' To wstępny szacunek.' : '')
  );
}

/**
 * The numbers of sessionResultsText on their own, in whole minutes, so the page can count
 * them up and down when they change.
 */
export function sessionResultsParts(
  capacity: Capacity,
  participants: number,
  tasks: number,
) {
  const tests = testMinutes(capacity, participants * tasks);
  const [low, high] = rankingMinutes(participants);
  const whole = (minutes: number) => Math.ceil(minutes - 1e-9);
  return {
    low: whole(tests + tasks * low),
    high: whole(tests + tasks * high),
    tests: whole(tests),
    guess: !capacity.measured,
  };
}

/** The same in full, shown on hover: where the time comes from. */
export function sessionEstimateText(
  capacity: Capacity,
  participants: number,
  tasks: number,
) {
  const submissions = participants * tasks;
  const queued = capacity.queuedGrades;
  const waiting = queued
    ? ` Najpierw skończy to, co już czeka: ${polishCount(queued, gradeForms)}.`
    : '';
  return (
    `Gdy ${polishCount(participants, participantForms)} odda ${polishCount(tasks, taskForms)}, ` +
    `serwer sprawdzi testami ${polishCount(submissions, solutionForms)}.${waiting} ` +
    `Sprawdza teraz ${gradingRate(capacity, false)} na minutę, więc testy zajmą ` +
    `${formatMinutes(testMinutes(capacity, submissions))}` +
    `${capacity.measured ? '' : ' (wstępny szacunek)'}. ` +
    'Ranking szybkości trwa dłużej: każde rozwiązanie jest mierzone wiele razy, osobno, ' +
    'zwykle 30–55 s na uczestnika w każdym zadaniu. Liczy się tylko dla zadań z wzorcami; ' +
    'bez nich wyniki są gotowe zaraz po testach.'
  );
}

/** The host's line beside „Rozpocznij sesję”: „Ocena po sesji: ok. 2 min (19 rozwiązań).” */
export function lobbyEstimateText(capacity: Capacity, submissions: number) {
  return (
    `Ocena po sesji: ${formatMinutes(gradingEstimate(capacity, submissions))} ` +
    `(${polishCount(submissions, solutionForms)}` +
    `${capacity.measured ? '' : ', wstępny szacunek'}).`
  );
}

/** „Na serwerze czeka 12 ocen · ok. 1 min”; nothing while the queue is empty. */
export function queueText(capacity: Capacity) {
  const queued = capacity.queuedGrades;
  if (queued === 0) return undefined;
  const verb = pluralRules().select(queued) === 'few' ? 'czekają' : 'czeka';
  return `Na serwerze ${verb} ${polishCount(queued, gradeForms)} · ${formatMinutes(capacity.queueMinutes)}`;
}

/** Seats of a full lobby on the home page, the host's included. */
const scenarioSeats = 20;
/** Tasks every participant hands in in the home page's scenarios. */
const scenarioTasks = 3;

/**
 * „Ile osób naraz?”: full lobbies whose participants all hand in every task at the same
 * moment, the worst case. Only the server's speed counts here, not its current queue.
 */
export function capacityScenarios(capacity: Capacity) {
  return [1, 5, 10].map((lobbies) => {
    const submissions = lobbies * (scenarioSeats - 1) * scenarioTasks;
    return {
      lobbies,
      label: `${lobbies} lobby × ${scenarioSeats} osób`,
      submissions,
      estimate: formatMinutes(
        gradingEstimate({ ...capacity, queuedGrades: 0 }, submissions),
      ),
    };
  });
}

/** The note under the home page's table: the workers, the speed and the assumption. */
export function capacityNote(capacity: Capacity) {
  const share = capacity.interactiveShare ?? 0;
  return (
    `Serwer ocenia naraz ${polishCount(capacity.workers, solutionForms)}` +
    // „Uruchom” in other sessions takes part of the workers: say why the rate is lower.
    (share >= 0.15
      ? `, ale ok. ${Math.round(share * 100)}% mocy zajmuje teraz „Uruchom”, więc `
      : ', ') +
    `${gradingRate(capacity, false)} na minutę` +
    `${capacity.measured ? '' : ' (wstępny szacunek)'}. ` +
    `Szacunek zakłada, że w każdym lobby ${polishCount(scenarioSeats - 1, participantForms)} ` +
    `oddaje po ${polishCount(scenarioTasks, taskForms)} w tej samej chwili; ` +
    'gdy oddają je w trakcie sesji, ocena trwa krócej.'
  );
}
