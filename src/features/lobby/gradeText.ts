import { runVerdictLabel } from '../workspace/runTypes';
import type { SpeedRanking, SubmissionGrade } from './lobbyApi';
import { percent, speedOf, speedWords } from './resultsModel';

/** The rankings whose times are still to come. */
export const measuring: SpeedRanking['status'][] = [
  'PREPARED',
  'WAITING_FOR_GRADES',
  'QUEUED',
  'RUNNING',
];

export function gradePending(grade: SubmissionGrade) {
  return grade.state === 'QUEUED' || grade.state === 'RUNNING';
}

/** The verdict in a few words: "Zaliczone", "Błędna odpowiedź", "Sprawdzanie…". */
export function gradeVerdict(grade: SubmissionGrade) {
  if (grade.state === 'FAILED') return 'Ocena nie powiodła się';
  if (grade.state !== 'FINISHED') return 'Sprawdzanie…';
  if (grade.verdict === 'ACCEPTED') return 'Zaliczone';
  if (grade.verdict === 'WRONG_ANSWER') return 'Błędna odpowiedź';
  return runVerdictLabel(grade.verdict);
}

/** The verdict with the passed tests, e.g. "Błędna odpowiedź · testy 2/3". */
export function gradeLabel(grade: SubmissionGrade) {
  if (grade.state !== 'FINISHED') return gradeVerdict(grade);
  const passed = grade.publicTests.passed + grade.hiddenTests.passed;
  const total = grade.publicTests.total + grade.hiddenTests.total;
  return total
    ? `${gradeVerdict(grade)} · testy ${passed}/${total}`
    : gradeVerdict(grade);
}

/** Colour of the verdict chip. */
export function gradeTone(
  grade: SubmissionGrade,
): 'pending' | 'passed' | 'failed' {
  if (gradePending(grade)) return 'pending';
  return grade.state === 'FINISHED' && grade.verdict === 'ACCEPTED'
    ? 'passed'
    : 'failed';
}

const rankingStates: Partial<Record<SpeedRanking['status'], string>> = {
  UNCONFIGURED: 'Zadanie nie ma wzorca.',
  PREPARED: 'Pomiar jeszcze się nie zaczął.',
  WAITING_FOR_GRADES: 'Pomiar czeka na ocenę rozwiązań.',
  GRADING_BLOCKED: 'Pomiar czeka na ponowienie przerwanej oceny.',
  QUEUED: 'Pomiar czeka w kolejce.',
  RUNNING: 'Trwa pomiar.',
  UNAVAILABLE: 'Nie udało się potwierdzić pomiaru.',
};

/**
 * The solution in its task's speed ranking, in the results' own words: "2. miejsce z 13" and
 * "81% szybkości wzorca, 19% wolniej", or why there is no place yet. Only accepted solutions are
 * measured, so nothing is said of the others.
 */
/** Why a solution has no grade, as told to the host and to the one who wrote it. */
export function noGradeReason(code: string | undefined) {
  switch (code) {
    case 'LEGACY_GRADING_UNVERIFIED':
      return 'Wynik tego starszego rozwiązania nie jest zweryfikowany.';
    case 'NOT_GRADED':
      return 'To rozwiązanie nie zostało ocenione.';
    // The solution was run, but what the tests of the task gave back cannot be a grade.
    case 'RUNNER_INVALID_RESPONSE':
      return 'Testy tego zadania zwróciły wynik, którego nie da się odczytać. Przypadków może być razem najwyżej 200, a ich nazwy muszą być bez spacji i polskich znaków.';
    case 'TASK_TESTS_BROKEN':
      return 'Testy tego zadania same mają błąd, więc nie da się ich uruchomić. Trzeba je poprawić w zadaniu.';
    case 'TASK_TESTS_TOO_LARGE':
      return 'Testy tego zadania mają za dużo danych, więc nie da się ich uruchomić. Trzeba zmniejszyć największe tablice.';
    default:
      return 'Ocena została przerwana.';
  }
}

export function speedPlace(
  ranking: SpeedRanking | undefined,
  userId: number,
  grade: SubmissionGrade | null | undefined,
): { place?: string; detail: string } | undefined {
  if (!ranking || !grade || gradeTone(grade) !== 'passed') return undefined;
  if (ranking.status !== 'READY')
    return { detail: rankingStates[ranking.status] ?? 'Brak wyniku pomiaru.' };
  const row = ranking.entries.find(
    // A participant's ranking has no names: their own row is marked instead.
    (entry) => entry.mine || entry.userId === userId,
  );
  // Passed, yet without a time: the Runner left it out, as it did not end well at every measurement.
  if (!row)
    return {
      detail:
        'Bez miejsca w rankingu: to rozwiązanie nie za każdym razem dawało ten sam wynik, więc nie dało się zmierzyć jego czasu.',
    };
  const shared =
    ranking.entries.filter(({ bestRank }) => bestRank === row.bestRank).length >
    1;
  return {
    place: `${row.bestRank}. miejsce z ${ranking.entries.length}${shared ? ', ex aequo' : ''}`,
    detail: `${percent(speedOf(row.relativeTime))} szybkości wzorca, ${speedWords(row.relativeTime, row.relation)}`,
  };
}
