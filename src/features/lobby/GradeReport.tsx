import type { CSSProperties, ReactNode } from 'react';
import { Button } from '../../shared/components/Button';
import { ExampleValue } from '../workspace/ExampleValue';
import { IntellijIcon } from '../workspace/IntellijIcon';
import { compareValues, valueLines } from '../workspace/documentLayout';
import {
  polish,
  runVerdictLabel,
  solutionLimits,
  timeLimit,
} from '../workspace/runTypes';
import { noGradeReason } from './gradeText';
import type { GradeTest, SubmissionGrade } from './lobbyApi';

type Retry = { pending: boolean; error: string; run: () => void };
type Finished = Extract<SubmissionGrade, { state: 'FINISHED' }>;

/** A tick, a red cross, or a struck circle for a test that has no result. */
export function GradeMark({ verdict }: { verdict: string }) {
  return (
    <span className="grade-mark" data-verdict={verdict}>
      <IntellijIcon
        name={
          verdict === 'ACCEPTED'
            ? 'testPassed'
            : verdict === 'NOT_RUN'
              ? 'testIgnored'
              : 'testError'
        }
      />
    </span>
  );
}

/** The whole grade in the panel's header: "Zaliczone 4 z 8 testów". */
export function GradeScore({ grade }: { grade: Finished }) {
  const passed = grade.publicTests.passed + grade.hiddenTests.passed;
  const total = grade.publicTests.total + grade.hiddenTests.total;
  return (
    <p className="grade-score" role="status">
      <GradeMark verdict={grade.verdict} />
      <span>
        Zaliczone {passed} z {total} {total === 1 ? 'testu' : 'testów'}
      </span>
    </p>
  );
}

/** Why tests went wrong or have no result, said once for all of them. */
function reason({ verdict, tests = [], cpuLimitMs }: Finished) {
  const missing = tests.filter(({ status }) => status === 'NOT_RUN').length;
  const without =
    missing === 0
      ? '.'
      : missing === tests.length
        ? ', dlatego testy nie mają wyników.'
        : `, dlatego ${missing} ${polish(missing, 'test nie ma', 'testy nie mają', 'testów nie ma')} wyniku.`;
  switch (verdict) {
    case 'COMPILATION_ERROR':
      return `Kod się nie kompiluje${without}`;
    case 'TIME_LIMIT_EXCEEDED':
      return `Rozwiązanie przekracza limit czasu (${timeLimit(cpuLimitMs)} na wszystkie testy razem)${without}`;
    case 'MEMORY_LIMIT_EXCEEDED':
      return `Rozwiązanie przekracza limit pamięci (${solutionLimits.memory})${without}`;
    case 'OUTPUT_LIMIT_EXCEEDED':
      return `Rozwiązanie wypisuje za dużo danych${without}`;
    case 'RUNTIME_ERROR':
      return `Rozwiązanie kończy się błędem wykonania${without}`;
    case 'EXECUTION_ERROR':
      return `Testów nie udało się uruchomić${without}`;
    default:
      return undefined;
  }
}

/**
 * The grade of one submitted solution, laid out to be read at a glance: one row for the public
 * tests, one for the hidden ones, one for the speed. What is common to many tests is said once
 * over them; only a failed public test opens into its data, with the differing part marked.
 * Nothing runs here: this is the grade made when the solution was submitted.
 */
export function GradeReport({
  grade,
  names = [],
  speed,
  retry,
  awaited = false,
}: {
  /** undefined while it loads, null when the solution was never graded. */
  grade: SubmissionGrade | null | undefined;
  /** The method's parameters, to call the values of a test's input by their names. */
  names?: readonly string[];
  /** The solution's place in the speed ranking, or why it has none. */
  speed?: { place?: string; detail: string };
  /** Offered when the grade was interrupted and may be run again. */
  retry?: Retry;
  /** For its author: the host has not shared the results yet. */
  awaited?: boolean;
}) {
  if (grade === undefined) return <Waiting>Ładowanie oceny…</Waiting>;
  if (grade === null)
    return (
      <p className="grade-note">
        {awaited
          ? 'Ocenę zobaczysz, gdy prowadzący udostępni wyniki.'
          : 'To rozwiązanie nie zostało ocenione.'}
      </p>
    );
  if (grade.state === 'FAILED')
    return (
      <div className="grade-interrupted">
        <p className="grade-note" role="status">
          {noGradeReason(grade.code)}
        </p>
        {retry?.error && (
          <p className="grade-note" data-tone="failed" role="alert">
            {retry.error}
          </p>
        )}
        {retry && grade.retryable && (
          <Button
            variant="secondary"
            onClick={retry.run}
            loading={retry.pending}
            loadingLabel="Zlecanie oceny…"
          >
            Ponów ocenę
          </Button>
        )}
      </div>
    );
  if (grade.state !== 'FINISHED')
    return (
      <Waiting>
        {grade.state === 'QUEUED'
          ? 'Rozwiązanie czeka w kolejce do oceny.'
          : 'Sprawdzamy rozwiązanie…'}
      </Waiting>
    );

  const why = reason(grade);
  const groups = [
    { label: 'Testy publiczne', hidden: false, counts: grade.publicTests },
    { label: 'Testy ukryte', hidden: true, counts: grade.hiddenTests },
  ].filter(({ counts }) => counts.total > 0);
  return (
    <div
      className="grade-report"
      style={widths(grade.tests ?? [], grade.verdict, names)}
    >
      {why && <p className="grade-note">{why}</p>}
      {groups.map(({ label, hidden, counts }) => (
        <section className="grade-part" key={label} aria-label={label}>
          <h3>
            {label}{' '}
            <span
              className="grade-count"
              data-tone={counts.passed < counts.total ? 'failed' : undefined}
            >
              {counts.passed} z {counts.total}
            </span>
          </h3>
          {/* Its author is told the public tests one by one, of the hidden ones only how many. */}
          {grade.tests?.some((test) => test.hidden === hidden) ? (
            <Tests
              tests={grade.tests.filter((test) => test.hidden === hidden)}
              verdict={grade.verdict}
              names={names}
            />
          ) : (
            <p>
              {counts.passed === counts.total
                ? 'Wszystkie zaliczone'
                : `Niezaliczone: ${counts.total - counts.passed}`}
            </p>
          )}
        </section>
      ))}
      {!grade.tests && (
        // Graded before the tests were kept one by one.
        <p className="grade-note grade-quiet">
          Ta ocena jest starsza i nie ma listy pojedynczych testów.
        </p>
      )}
      {speed && (
        <section className="grade-part" aria-label="Szybkość">
          <h3>Szybkość</h3>
          <p className="grade-speed">
            {speed.place && <span>{speed.place}</span>}{' '}
            <span className="grade-quiet">{speed.detail}</span>
          </p>
        </section>
      )}
    </div>
  );
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="grade-note grade-waiting" role="status">
      <IntellijIcon name="progress" />
      {children}
    </p>
  );
}

/** In characters: names longer than this wrap instead of taking more room. */
const widestName = 40;

/** Numbers for the stylesheet, which counts them in characters. */
function sizes(values: Record<string, number>) {
  return values as CSSProperties;
}

/** What is said beside a test: only a verdict other than the whole solution's, which stands over the code. */
function ownVerdict({ status }: GradeTest, verdict: string) {
  return ['ACCEPTED', 'NOT_RUN', verdict].includes(status)
    ? ''
    : runVerdictLabel(status).toLowerCase();
}

function failed({ status }: GradeTest) {
  return status !== 'ACCEPTED' && status !== 'NOT_RUN';
}

/**
 * How wide the columns are, one measure for the whole report: the tests of both groups stand in
 * the same columns, and so do the inputs and the results of the failed ones.
 */
function widths(
  tests: readonly GradeTest[],
  verdict: string,
  names: readonly string[],
) {
  const data = tests
    .filter((test) => failed(test) && !test.hidden)
    .map((test) => readData(test, names));
  const longest = tests.map((test) => {
    const own = ownVerdict(test, verdict);
    return test.id.length + (own ? own.length + 1 : 0);
  });
  return sizes({
    '--grade-name': Math.min(widestName, Math.max(0, ...longest)),
    '--grade-input': Math.max(0, ...data.map(({ input }) => input.longest)),
    '--grade-result': Math.max(0, ...data.map(({ longest }) => longest)),
  });
}

/** Tests side by side, in the task's order: a test keeps its place from one solution to the next. */
function Tests({
  tests,
  verdict,
  names,
}: {
  tests: readonly GradeTest[];
  verdict: string;
  names: readonly string[];
}) {
  return (
    <ul className="grade-tests">
      {tests.map((test) => {
        const own = ownVerdict(test, verdict);
        // A failed public test takes the whole row for its data.
        const open = failed(test) && !test.hidden;
        return (
          <li key={test.id} data-open={open || undefined}>
            <p
              className="grade-test"
              data-tone={failed(test) ? 'failed' : undefined}
            >
              <GradeMark verdict={test.status} />
              <span className="grade-name">{test.id}</span>
              {own ? (
                <span className="grade-quiet">{own}</span>
              ) : (
                <span className="sr-only">
                  {test.status === 'ACCEPTED'
                    ? 'zaliczony'
                    : failed(test)
                      ? 'niezaliczony'
                      : 'bez wyniku'}
                </span>
              )}
            </p>
            {open && <TestData test={test} names={names} />}
          </li>
        );
      })}
    </ul>
  );
}

/** A failed test's values as they are written: the arguments by name, the results compared. */
function readData(
  { input, expectedOutput, actualOutput }: GradeTest,
  names: readonly string[],
) {
  // The runner gives a method's arguments as a list, one for each parameter.
  const named =
    names.length > 0 && Array.isArray(input) && input.length === names.length;
  const { expected, actual } = compareValues(
    written(expectedOutput),
    written(actualOutput),
  );
  return {
    input: valueLines(
      (named ? (input as unknown[]) : [input]).map(written),
      named ? names : [],
    ),
    expected,
    actual,
    longest: Math.max(
      expected.length,
      actual.reduce((sum, { text }) => sum + text.length, 0),
    ),
  };
}

function written(value: unknown) {
  return value === undefined ? '' : JSON.stringify(value);
}

/** What a failed public test was given, what it should return and what came instead. */
function TestData({
  test,
  names,
}: {
  test: GradeTest;
  names: readonly string[];
}) {
  // The runner leaves out the values that are too long.
  if (test.input === undefined && test.expectedOutput === undefined)
    return (
      <p className="grade-data grade-quiet">
        Dane tego testu są zbyt długie, żeby je tu pokazać.
      </p>
    );
  const { input, expected, actual } = readData(test, names);
  return (
    <dl className="grade-data">
      {test.input !== undefined && (
        <div className="grade-input">
          <dt>Wejście</dt>
          <dd>
            {input.lines.map(({ name, value }, index) => (
              <span className={name && 'grade-argument'} key={index}>
                {name && (
                  <>
                    <span>{name}</span> <span>=</span>{' '}
                  </>
                )}
                <span>
                  <ExampleValue text={value} />
                </span>
              </span>
            ))}
          </dd>
        </div>
      )}
      <div className="grade-result">
        {expected && (
          <>
            <dt>Oczekiwano</dt>
            <dd>
              <ExampleValue text={expected} />
            </dd>
          </>
        )}
        <dt>Otrzymano</dt>
        {test.actualOutput === undefined ? (
          <dd className="grade-words">
            {test.status === 'WRONG_ANSWER'
              ? 'null albo wartość zbyt długa, żeby ją tu pokazać'
              : runVerdictLabel(test.status).toLowerCase()}
          </dd>
        ) : (
          <dd>
            {actual.map(({ text, differs }, index) =>
              differs && expected ? (
                <mark key={index}>
                  <ExampleValue text={text} />
                </mark>
              ) : (
                <ExampleValue key={index} text={text} />
              ),
            )}
          </dd>
        )}
      </div>
    </dl>
  );
}
