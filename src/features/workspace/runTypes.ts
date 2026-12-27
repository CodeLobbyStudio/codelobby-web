export type RunSnapshot = {
  taskVersionId: string;
  files: { path: string; content: string }[];
};

export type TestResult = {
  testId: string;
  status: string;
  input: unknown;
  expectedOutput: unknown;
  actualOutput: unknown;
  /** What the program printed in this case, and what it threw; none when there was nothing. */
  stdout?: string;
  stderr?: string;
};

export type RunResult = {
  status: string;
  passedTests: number;
  totalTests: number;
  testResults: TestResult[];
  compileOutput: string | null;
};

export type RunOutcome =
  | { kind: 'result'; result: RunResult }
  | { kind: 'error'; code: string; message: string; retryable: boolean };

const verdictLabels = new Map([
  ['ACCEPTED', 'Zaliczony'],
  ['WRONG_ANSWER', 'Błąd'],
  ['COMPILATION_ERROR', 'Błąd kompilacji'],
  ['TIME_LIMIT_EXCEEDED', 'Przekroczony limit czasu'],
  ['MEMORY_LIMIT_EXCEEDED', 'Przekroczony limit pamięci'],
  ['RUNTIME_ERROR', 'Błąd wykonania'],
  ['OUTPUT_LIMIT_EXCEEDED', 'Przekroczony limit danych wyjściowych'],
  ['EXECUTION_ERROR', 'Błąd uruchomienia testów'],
  ['NOT_RUN', 'Nie uruchomiono'],
]);

/**
 * What a solution may use for all its tests together, as the backend asks the engine for
 * (RunnerSubmission.Limits): said wherever somebody chooses tests or has gone over it. A task whose
 * references need longer gets more time, up to `longest`; then its own limit comes with the data.
 */
export const solutionLimits = {
  time: '4 s',
  longest: '10 s',
  memory: '128 MB',
};

/** „8 s”: the time limit of this very task, or the usual one when the data does not say. */
export const timeLimit = (cpuLimitMs?: number) =>
  cpuLimitMs === undefined ? solutionLimits.time : `${cpuLimitMs / 1000} s`;

/** The limit gone over, or nothing when the verdict is not about one. */
export function limitWords(status: string, cpuLimitMs?: number) {
  if (status === 'TIME_LIMIT_EXCEEDED')
    return `Limit to ${timeLimit(cpuLimitMs)} na wszystkie testy razem.`;
  if (status === 'MEMORY_LIMIT_EXCEEDED')
    return `Limit to ${solutionLimits.memory} pamięci.`;
  return undefined;
}

export function runVerdictLabel(status: string) {
  return verdictLabels.get(status) ?? status;
}

/** The overall verdict in words: "Wszystkie testy zaliczone", "Błędna odpowiedź", … */
export function runSummary(status: string) {
  if (status === 'ACCEPTED') return 'Wszystkie testy zaliczone';
  if (status === 'WRONG_ANSWER') return 'Błędna odpowiedź';
  return runVerdictLabel(status);
}

/** The Polish word for a count: 1 test, 2 testy, 5 testów. */
export function polish(count: number, one: string, few: string, many: string) {
  if (count === 1) return one;
  const last = count % 10;
  const lastTwo = count % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}

/** The icon IntelliJ shows for a test with this result. */
export function testIcon(status: string) {
  if (status === 'ACCEPTED') return 'testPassed' as const;
  if (status === 'WRONG_ANSWER') return 'testFailed' as const;
  if (status === 'NOT_RUN') return 'testIgnored' as const;
  return 'testError' as const;
}
