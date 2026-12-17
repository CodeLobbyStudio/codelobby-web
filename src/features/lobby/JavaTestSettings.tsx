import { useId } from 'react';
import { Icon } from '../../shared/components/Icon';
import { MethodSignature } from '../workspace/MethodSignature';
import { solutionLimits } from '../workspace/runTypes';
import { javaMethodLabel, type JavaTestInference } from './inferJavaTests';
import { designedClass } from './javaTaskConfig';
import type { JavaSuite, TaskFile } from './lobbyApi';

/** The cases a loop makes are counted only when they run: the limit has to be known before. */
const caseLimit = '(publiczne i ukryte razem najwyżej 200)';

function suiteLabel(suite: Omit<JavaSuite, 'method'>) {
  return suite.testIds.length
    ? `${suite.mainClass} · ${suite.testIds.length} przyp.`
    : `${suite.mainClass} · przypadki odczytane przy uruchomieniu ${caseLimit}`;
}

/** "1 przypadek", "2 przypadki", "5 przypadków". */
function caseCount(count: number) {
  if (count === 1) return '1 przypadek';
  const ones = count % 10;
  const tens = count % 100;
  return ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)
    ? `${count} przypadki`
    : `${count} przypadków`;
}

function suiteWords(suite: Omit<JavaSuite, 'method'>) {
  return suite.testIds.length
    ? `${suite.mainClass} · ${caseCount(suite.testIds.length)}`
    : `${suite.mainClass} · przypadki odczytamy przy uruchomieniu ${caseLimit}`;
}

type Props = {
  files: TaskFile[];
  inference: JavaTestInference;
  selectMethod: (method: string) => void;
  /**
   * cards: the task form; flow: the lobby wizard's step, one list of what checks the solutions
   * (the method, the public and the hidden tests), each with its state in an icon and words.
   */
  layout?: 'cards' | 'flow';
  /** Opens the files step (flow): everything here is read from the files. */
  onEditFiles?: () => void;
  /** Makes the missing file of tests, ready to be filled in, and opens it. */
  onAddTests?: (role: 'VISIBLE_TEST' | 'HIDDEN_TEST') => void;
  /** Makes the class the method uses and no file has (JavaTestInference.missingClass), and opens it. */
  onAddShared?: (name: string) => void;
  /**
   * The wizard, after „Dalej” met a problem here: the id the problem's own words take, so the
   * focus goes to them (and no copy is shown above the step).
   */
  errorId?: string;
};

export function JavaTestSettings({
  files,
  inference,
  selectMethod,
  layout = 'cards',
  onEditFiles,
  onAddTests,
  onAddShared,
  errorId,
}: Props) {
  const hasPublic = files.some(({ type }) => type === 'VISIBLE_TEST');
  const hasHidden = files.some(({ type }) => type === 'HIDDEN_TEST');
  if (layout === 'flow')
    return (
      <FlowChecks
        inference={inference}
        selectMethod={selectMethod}
        hasPublic={hasPublic}
        hasHidden={hasHidden}
        onEditFiles={onEditFiles}
        onAddTests={onAddTests}
        onAddShared={onAddShared}
        errorId={errorId}
      />
    );
  return (
    <div className="create-testing">
      <div className="create-grading-overview">
        <div className="create-test-heading" data-tone="mint">
          <Icon name="eye" />
          <div>
            <h3>Testy publiczne</h3>
            <p>
              {hasPublic
                ? 'Uczestnik uruchamia je w edytorze przyciskiem Run.'
                : 'Opcjonalne. Dodaj plik testów publicznych, aby włączyć Run.'}
            </p>
            {inference.publicSuite && (
              <small>{suiteLabel(inference.publicSuite)}</small>
            )}
          </div>
        </div>
        <div className="create-test-heading" data-tone="lilac">
          <Icon name="lock" />
          <div>
            <h3>Testy ukryte</h3>
            <p>
              {hasHidden
                ? 'Runner odczyta przypadki z plików i sprawdzi je po oddaniu.'
                : 'Dodaj pliki testów ukrytych do projektu, aby użyć ich w ocenie końcowej.'}
            </p>
            {inference.hiddenSuite && (
              <small>{suiteLabel(inference.hiddenSuite)}</small>
            )}
          </div>
        </div>
        <div className="create-test-heading" data-tone="blue">
          <Icon name="chart" />
          <div>
            <h3>Ranking szybkości</h3>
            <p>
              Wzorce dodasz poniżej.{' '}
              {hasHidden
                ? 'Po sesji Runner porówna czasy zaliczonych rozwiązań na testach ukrytych.'
                : 'Jeśli zadanie ma tylko testy publiczne, pomiar będzie korzystał z nich.'}
            </p>
          </div>
        </div>
      </div>
      {inference.methods.length > 1 && (
        <label className="lobby-field create-method-choice">
          Metoda uczestnika
          <select
            value={inference.method ? javaMethodLabel(inference.method) : ''}
            onChange={(event) => selectMethod(event.target.value)}
          >
            <option value="">Wybierz metodę z plików rozwiązania</option>
            {inference.methods.map((method) => {
              const label = javaMethodLabel(method);
              return (
                <option key={label} value={label}>
                  {label}
                </option>
              );
            })}
          </select>
        </label>
      )}
      {inference.method && inference.methods.length === 1 && (
        <div className="create-signature">
          <span>Metoda z pliku</span>
          <MethodSignature
            returnType={inference.method.returnType}
            owner={inference.method.className}
            name={inference.method.methodName}
            parameters={inference.method.parameterTypes.map((type) => ({
              type,
              name: '',
            }))}
          />
        </div>
      )}
      {inference.error && (
        <p className="create-test-warning">{inference.error}</p>
      )}
      <p className="lobby-hint">
        W testach użyj <code>Cases.equal</code>. Gdy kolejność wyników jest
        dowolna, użyj <code>Cases.anyOrder</code>.
      </p>
    </div>
  );
}

/**
 * The wizard: what checks the solutions, read from the project's files, as one list. Each row has
 * the colour and icon of its file role from the files step (blue eye: public tests, amber crossed
 * eye: hidden ones), its name with what was found right after it (as the method stands after
 * „Metoda” in the description step) and what it does for the participant. The right edge is for
 * what can be done there: choosing among several methods, adding what is missing (said in words,
 * not in colour alone).
 */
function FlowChecks({
  inference,
  selectMethod,
  hasPublic,
  hasHidden,
  onEditFiles,
  onAddTests,
  onAddShared,
  errorId,
}: {
  inference: JavaTestInference;
  selectMethod: (method: string) => void;
  hasPublic: boolean;
  hasHidden: boolean;
  onEditFiles?: () => void;
  /** Makes the missing file of tests, ready to be filled in, and opens it. */
  onAddTests?: (role: 'VISIBLE_TEST' | 'HIDDEN_TEST') => void;
  onAddShared?: (name: string) => void;
  errorId?: string;
}) {
  const titleId = useId();
  const method = inference.method;
  const many = inference.methods.length > 1;
  // A problem stands in the row it is about (red, in place of the row's words); one about the
  // tests as a whole stands under the list, in its own box.
  const errorIn = (row: 'method' | 'public' | 'hidden') =>
    inference.errorAt === row ? inference.error : undefined;
  const methodError = errorIn('method');
  const publicError = errorIn('public');
  const hiddenError = errorIn('hidden');
  const listError =
    inference.error && !(methodError || publicError || hiddenError)
      ? inference.error
      : undefined;
  // No test file at all is not a mistake made here: the two rows already say what to add, so one
  // calm line says that one of them is needed. It turns red once „Dalej” was pressed (errorId).
  const noTests = !hasPublic && !hasHidden;
  // What can be done about a row stands at its right edge, as „Zmień” and „Popraw” do in the
  // last step: violet for what may be added, red-rimmed for what holds the step back.
  const toFiles = (words: string, fix: boolean, go = onEditFiles) => (
    <div className="wizard-check-action">
      {onEditFiles ? (
        <button
          type="button"
          className={fix ? 'wizard-review-edit is-fix' : 'wizard-review-edit'}
          onClick={go}
        >
          {words}
        </button>
      ) : (
        !fix && <span className="wizard-check-missing">Brak</span>
      )}
    </div>
  );
  /** A set of tests: nothing to do when read, „Popraw” when it has a problem, „Dodaj” when none. */
  const suiteAction = (
    found: boolean,
    error: string | undefined,
    has: boolean,
    add: string,
    role: 'VISIBLE_TEST' | 'HIDDEN_TEST',
  ) =>
    error
      ? toFiles('Popraw w plikach', true)
      : !found &&
        !has &&
        toFiles(add, false, onAddTests && (() => onAddTests(role)));
  const note = (error: string | undefined, words: string) =>
    error ? (
      // After „Dalej” the problem itself takes the focus (errorId), not a copy of it above.
      <span
        className="wizard-check-note is-error"
        role="alert"
        id={errorId}
        tabIndex={errorId ? -1 : undefined}
      >
        {error}
      </span>
    ) : (
      <span className="wizard-check-note">{words}</span>
    );
  return (
    <section
      className="wizard-content-section wizard-checks"
      aria-labelledby={titleId}
    >
      <div className="wizard-content-heading">
        <h3 id={titleId}>Sprawdzanie rozwiązań</h3>
      </div>
      <p className="wizard-content-hint">
        Odczytane z plików projektu.{' '}
        {onEditFiles && (
          <button type="button" className="wizard-undo" onClick={onEditFiles}>
            Zmień w „Plikach projektu”
          </button>
        )}
      </p>
      <ul className="wizard-check-list">
        <li
          data-kind="method"
          data-state={methodError ? 'error' : method ? 'ok' : 'missing'}
        >
          <span className="wizard-check-icon" aria-hidden="true">
            <Icon name={methodError ? 'alert' : 'code'} />
          </span>
          <div className="wizard-check-text">
            <span className="wizard-check-head">
              <span className="wizard-check-title">Metoda uczestnika</span>
              {method && !many && (
                <span className="wizard-check-value">
                  {method.methodName === designedClass ? (
                    'cała klasa ' + method.className
                  ) : (
                    <MethodSignature
                      returnType={method.returnType}
                      owner={method.className}
                      name={method.methodName}
                      parameters={method.parameterTypes.map((type) => ({
                        type,
                        name: '',
                      }))}
                    />
                  )}
                </span>
              )}
            </span>
            {note(
              methodError,
              method
                ? method.methodName === designedClass
                  ? 'Uczestnik pisze klasę, a testy wywołują po kolei jej metody.'
                  : 'Uczestnik ją uzupełnia, a testy ją wywołują.'
                : many
                  ? 'W plikach do edycji jest kilka metod: wybierz tę do uzupełnienia.'
                  : 'Nie ma jej w plikach do edycji.',
            )}
          </div>
          {many ? (
            <div className="wizard-check-action">
              <select
                aria-label="Metoda uczestnika"
                value={method ? javaMethodLabel(method) : ''}
                onChange={(event) => selectMethod(event.target.value)}
              >
                <option value="">Wybierz metodę</option>
                {inference.methods.map((option) => {
                  const label = javaMethodLabel(option);
                  return (
                    <option key={label} value={label}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
          ) : method ? (
            methodError &&
            (inference.missingClass && onAddShared
              ? toFiles('Dodaj klasę ' + inference.missingClass, true, () =>
                  onAddShared(inference.missingClass!),
                )
              : toFiles('Popraw w plikach', true))
          ) : (
            toFiles('Dodaj metodę', !!methodError)
          )}
        </li>
        <li
          data-kind="VISIBLE_TEST"
          data-state={publicError ? 'error' : hasPublic ? 'ok' : 'missing'}
        >
          <span className="wizard-check-icon" aria-hidden="true">
            <Icon name={publicError ? 'alert' : 'eye'} />
          </span>
          <div className="wizard-check-text">
            <span className="wizard-check-head">
              <span className="wizard-check-title">Testy publiczne</span>
              {inference.publicSuite && (
                <span className="wizard-check-value">
                  {suiteWords(inference.publicSuite)}
                </span>
              )}
            </span>
            {note(
              publicError,
              hasPublic
                ? 'Uczestnik uruchamia je przyciskiem Run i widzi wyniki, nie kod.'
                : 'Bez nich uczestnik nie sprawdzi kodu przyciskiem Run.',
            )}
          </div>
          {suiteAction(
            !!inference.publicSuite,
            publicError,
            hasPublic,
            'Dodaj testy publiczne',
            'VISIBLE_TEST',
          )}
        </li>
        <li
          data-kind="HIDDEN_TEST"
          data-state={hiddenError ? 'error' : hasHidden ? 'ok' : 'missing'}
        >
          <span className="wizard-check-icon" aria-hidden="true">
            <Icon name={hiddenError ? 'alert' : 'eyeOff'} />
          </span>
          <div className="wizard-check-text">
            <span className="wizard-check-head">
              <span className="wizard-check-title">Testy ukryte</span>
              {inference.hiddenSuite && (
                <span className="wizard-check-value">
                  {suiteWords(inference.hiddenSuite)}
                </span>
              )}
            </span>
            {note(
              hiddenError,
              hasHidden
                ? `Uczestnik ich nie widzi. Sprawdzą rozwiązanie po oddaniu: ma ${solutionLimits.time} i ${solutionLimits.memory} na wszystkie testy razem. Gdy Twój wzorzec jest wolniejszy, czasu jest więcej.`
                : hasPublic
                  ? 'Bez nich ocena opiera się tylko na testach publicznych.'
                  : 'Uczestnik ich nie widzi. Sprawdzają rozwiązanie po oddaniu.',
            )}
          </div>
          {suiteAction(
            !!inference.hiddenSuite,
            hiddenError,
            hasHidden,
            'Dodaj testy ukryte',
            'HIDDEN_TEST',
          )}
        </li>
      </ul>
      {listError &&
        (noTests && !errorId ? (
          <p className="wizard-check-need">
            Potrzebny jest co najmniej jeden plik z testami: publicznymi albo
            ukrytymi.
          </p>
        ) : (
          <p
            className="wizard-check-error"
            role="alert"
            id={errorId}
            tabIndex={errorId ? -1 : undefined}
          >
            <Icon name="alert" />
            <span>{listError}</span>
          </p>
        ))}
    </section>
  );
}
