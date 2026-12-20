import { onceNeeded } from '../../shared/onceNeeded';
import { IntellijIcon } from './IntellijIcon';
import type { RunOutcome } from './runTypes';
import {
  limitWords,
  polish,
  runSummary,
  runVerdictLabel,
  testIcon,
} from './runTypes';

function diagnostic(value: unknown) {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

const milliseconds = onceNeeded(
  () =>
    new Intl.NumberFormat('pl-PL', {
      style: 'unit',
      unit: 'millisecond',
      maximumFractionDigits: 0,
    }),
);

/** The icon IntelliJ shows before a test: a green tick, a cross, or a struck circle. */
export function RunMark({ verdict }: { verdict: string }) {
  return (
    <span className="run-mark" data-verdict={verdict}>
      <IntellijIcon name={testIcon(verdict)} />
    </span>
  );
}

/**
 * The result of a run in one line, as IntelliJ's test status line beside the Run
 * toolbar shows it: "2 testy zaliczone" and, greyed, "2 testy łącznie, 76 ms CPU";
 * a failure in red: "1 test niezaliczony, 1 zaliczony".
 */
export function RunStatus({
  status,
  passed,
  total,
  cpuMs,
}: {
  status: string;
  passed: number;
  total: number;
  cpuMs?: number | null;
}) {
  const failed = Math.max(0, total - passed);
  const counted = status === 'ACCEPTED' || status === 'WRONG_ANSWER';
  return (
    <p className="run-status">
      <IntellijIcon name={testIcon(status)} />
      <span className="run-status-state">
        {status === 'ACCEPTED' ? (
          `${passed} ${polish(passed, 'test zaliczony', 'testy zaliczone', 'testów zaliczonych')}`
        ) : (
          <>
            <span className="run-status-failed">
              {counted
                ? `${failed} ${polish(failed, 'test niezaliczony', 'testy niezaliczone', 'testów niezaliczonych')}`
                : runSummary(status)}
            </span>
            {passed > 0 &&
              `, ${passed} ${polish(passed, 'zaliczony', 'zaliczone', 'zaliczonych')}`}
          </>
        )}
      </span>{' '}
      <span className="run-status-total">
        {total} {polish(total, 'test', 'testy', 'testów')} łącznie
        {cpuMs != null && `, ${milliseconds().format(cpuMs)} CPU`}
      </span>
    </p>
  );
}

type TestLine = {
  id: string;
  status: string;
  input?: unknown;
  expectedOutput?: unknown;
  actualOutput?: unknown;
  stdout?: string;
  stderr?: string;
};

// IntelliJ prints a failed comparison as "Expected :…" over "Actual   :…".
const fieldLabels = [
  ['input', 'Wejście    :'],
  ['expectedOutput', 'Oczekiwano :'],
  ['actualOutput', 'Otrzymano  :'],
] as const;

/** Said in place of a value the server gave no text for: a null, or one over its limit. */
const noText = 'null albo wartość zbyt długa, żeby ją tu pokazać';

/**
 * One run of the public tests printed like IntelliJ's Run console: a line per test
 * with its icon, what went wrong under each failed one (the labels in the console's
 * colour, the values in red), then an empty line and the exit code. The summary
 * stands in the status line (RunStatus).
 */
export function RunResults({
  outcome,
  tests,
  cpuLimitMs,
  stale,
}: {
  outcome: RunOutcome;
  tests: readonly { id: string; title: string }[];
  cpuLimitMs?: number;
  stale: boolean;
}) {
  if (outcome.kind === 'error') {
    return (
      <div className="run-lines" role="alert">
        <p className="run-line run-line--error" data-problem="">
          {outcome.message}
        </p>
        {outcome.retryable && (
          <p className="run-line">Możesz ponowić próbę ręcznie.</p>
        )}
      </div>
    );
  }

  const { result } = outcome;
  return (
    <div className="run-lines">
      {stale && (
        <p className="run-line workspace-stale">
          Wynik dotyczy poprzedniej treści plików.
        </p>
      )}
      {result.compileOutput && (
        <pre className="workspace-diagnostic" data-problem="">
          {result.compileOutput}
        </pre>
      )}
      <TestLines
        tests={result.testResults.map((test) => ({ ...test, id: test.testId }))}
        titleOf={(id) => tests.find((test) => test.id === id)?.title ?? id}
        cpuLimitMs={cpuLimitMs}
      />
      <p className="run-line run-exit">
        Proces zakończony kodem wyjścia {result.status === 'ACCEPTED' ? 0 : 1}
      </p>
    </div>
  );
}

/**
 * Tests as lines of IntelliJ's console: the icon and the name, a failed test's verdict
 * in grey and, under it, what went wrong ("Oczekiwano :…" over "Otrzymano  :…", the
 * values in red). Then, for every test, what the program printed and, in red, what it threw.
 */
function TestLines({
  tests,
  titleOf,
  cpuLimitMs,
}: {
  tests: readonly TestLine[];
  titleOf: (id: string) => string;
  cpuLimitMs?: number;
}) {
  return tests.map((test) => {
    const passed = test.status === 'ACCEPTED';
    const given = fieldLabels.filter(([key]) => test[key] != null);
    // A wrong answer is two values side by side: with one missing it would look like a mistake.
    const fields =
      given.length && test.status === 'WRONG_ANSWER'
        ? fieldLabels.filter(([key]) => key !== 'input' || test[key] != null)
        : given;
    return (
      <div className="run-test" key={test.id}>
        <p
          className="run-line"
          data-problem={passed || test.status === 'NOT_RUN' ? undefined : ''}
        >
          <RunMark verdict={test.status} />
          <span>{titleOf(test.id)}</span>
          {passed ? (
            <span className="sr-only">, zaliczony</span>
          ) : (
            <span className="run-test-verdict">
              {runVerdictLabel(test.status)}
            </span>
          )}
        </p>
        {limitWords(test.status, cpuLimitMs) && (
          <p className="run-line run-detail">
            {limitWords(test.status, cpuLimitMs)}
          </p>
        )}
        {!passed &&
          (fields.length === 0 ? (
            // Its verdict says it all when it was not run or was stopped; a failure needs a reason.
            !test.stderr &&
            /^(?:RUNTIME|EXECUTION)_ERROR$/.test(test.status) && (
              <p className="run-line run-detail">
                Szczegóły diagnostyczne są niedostępne.
              </p>
            )
          ) : (
            <div className="run-detail">
              {fields.map(([key, label]) => (
                <p className="run-line" key={key}>
                  {label}
                  {test[key] == null ? (
                    <span className="run-test-verdict">{noText}</span>
                  ) : (
                    <span className="run-line--error">
                      {diagnostic(test[key])}
                    </span>
                  )}
                </p>
              ))}
            </div>
          ))}
        {test.stdout && <pre className="run-printed">{test.stdout}</pre>}
        {test.stderr && (
          <pre className="run-printed run-line--error">{test.stderr}</pre>
        )}
      </div>
    );
  });
}
