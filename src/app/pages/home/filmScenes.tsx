import { Fragment } from 'react';
import { Icon } from '../../../shared/components/Icon';
import { CodeTiles } from './CodeTiles';
import { CodeLine } from './Code';
import {
  Avatar,
  EditorPanel,
  LobbyHead,
  Page,
  PersonChip,
  PersonName,
  Ring,
  Typed,
  Wide,
  type PersonId,
} from './filmParts';
import { at, away } from './motion';

/*
 * The scenes are the real screens of the app, smaller: the same places, words and colors, so what
 * was seen here is recognized there. They tell one story: Ola solves the task and hands it in, the
 * host opens in the results the code she wrote; then how it began: a lobby made, and Ola joining it.
 */
const lobbyName = 'Kolokwium z algorytmów';
const taskName = 'Największa suma';
const lobbyCode = 'K7Q2M4PZ';

const wizard = ['Sesja', 'Zadanie', 'Przegląd'];
const arriving: readonly PersonId[] = ['kuba', 'maja', 'tomek', 'ewa'];

export function CreateScene({ step }: { step: number }) {
  const page = step < 4 ? 0 : step < 8 ? 1 : 2;
  const made = step >= 10;
  const here = arriving.slice(0, Math.max(0, step - 13));
  return (
    <>
      <LobbyHead title="Utwórz lobby" away={away(step, 0, 10)}>
        Ustaw sesję i wybierz, nad czym będą pracować uczestnicy.
      </LobbyHead>
      <LobbyHead title={lobbyName} state="waiting" away={away(step, 10)}>
        Prowadzisz · Java<Wide> · 45 min</Wide>
      </LobbyHead>
      <div className="film-sheet">
        <Page name="wizard" away={away(step, 0, 10)}>
          <span className="film-steps">
            {wizard.map((name, index) => (
              <span
                key={name}
                data-state={
                  index < page ? 'done' : index === page ? 'now' : undefined
                }
              >
                <i>{index < page ? <Icon name="check" /> : index + 1}</i>
                {name}
              </span>
            ))}
          </span>
          <div className="film-pages">
            <Page name="session" away={away(step, 0, 4)}>
              <strong>Ustaw sesję</strong>
              <span className="film-label">Nazwa lobby</span>
              <span
                className="film-input"
                data-point="name"
                data-focus={(step >= 2 && step < 4) || undefined}
              >
                {step >= 2 ? (
                  <Typed text={lobbyName} writing={step === 2} gap={48} />
                ) : (
                  <span className="film-hint">np. Laboratorium</span>
                )}
              </span>
              <span className="film-fields">
                <span>
                  <span className="film-label">Liczba miejsc</span>
                  <Choice of={['5', '10', '15', '20']} chosen={1} />
                </span>
                <span>
                  <span className="film-label">Czas sesji w minutach</span>
                  <Choice of={['15', '30', '45', '60']} chosen={2} />
                </span>
              </span>
            </Page>
            <Page name="tasks" away={away(step, 4, 8)}>
              <strong>Nad czym będą pracować uczestnicy?</strong>
              {[
                [taskName, 'Średnie'],
                ['Pamięć podręczna LRU', 'Trudne'],
                ['Policz małe samogłoski', 'Łatwe'],
              ].map(([name, level], index) => (
                <span
                  key={name}
                  className="film-pick"
                  data-point={index ? undefined : 'task'}
                  data-chosen={(!index && step >= 6) || undefined}
                >
                  <span>
                    {name}
                    <small>{level}</small>
                  </span>
                  <i>
                    <Icon name="check" />
                  </i>
                </span>
              ))}
            </Page>
            <Page name="review" away={away(step, 8)}>
              <strong>Wszystko gotowe?</strong>
              <span className="film-summary">
                {(
                  [
                    ['users', lobbyName, '10 osób z prowadzącym · 45 min'],
                    ['tasks', taskName, 'Z Twoich zadań'],
                    [
                      'chart',
                      'Testy publiczne i ukryte',
                      'Z rankingiem szybkości',
                    ],
                  ] as const
                ).map(([icon, name, note]) => (
                  <span key={name}>
                    <i>
                      <Icon name={icon} />
                    </i>
                    <span>
                      {name}
                      <small>{note}</small>
                    </span>
                  </span>
                ))}
              </span>
            </Page>
          </div>
          <span className="film-button film-next" data-point="next">
            {['Dalej: Zadanie', 'Dalej: Przegląd', 'Utwórz lobby'][page]}
            <Icon name="arrowRight" />
          </span>
        </Page>
        <Page name="room" away={away(step, 10)}>
          <div className="film-code">
            <span className="film-over">Kod zaproszenia</span>
            {made ? (
              <CodeTiles text={lobbyCode} className="film-tiles" />
            ) : (
              <span className="film-tiles-space" />
            )}
            <span className="film-row">
              <span className="film-pill">
                <Icon name="copy" /> Skopiuj kod
              </span>
              <span
                className="film-pill"
                data-point="link"
                data-done={step >= 13 || undefined}
              >
                <Icon name={step >= 13 ? 'check' : 'send'} />
                {step >= 13 ? 'Skopiowano' : 'Skopiuj link'}
              </span>
            </span>
            <span className="film-note">
              Uczestnicy wpiszą kod albo otworzą link, który wpisze go za nich.
            </span>
          </div>
          <div className="film-box film-people">
            <span className="film-row film-row-wide">
              <strong>W lobby</strong>
              <span className="film-count">{here.length} z 9 miejsc</span>
            </span>
            <span className="film-seats">
              <i style={{ transform: `scaleX(${here.length / 9})` }} />
            </span>
            <span className="film-chips">
              {here.length ? (
                here.map((id) => <PersonChip key={id} of={id} />)
              ) : (
                <span className="film-note">Czekamy na pierwsze osoby</span>
              )}
            </span>
            <span className="film-button">
              Rozpocznij sesję <Icon name="arrowRight" />
            </span>
          </div>
        </Page>
      </div>
    </>
  );
}

function Choice({ of, chosen }: { of: readonly string[]; chosen: number }) {
  return (
    <span className="film-choice">
      {of.map((value, index) => (
        <span key={value} data-chosen={index === chosen || undefined}>
          {value}
        </span>
      ))}
    </span>
  );
}

/** The lobby page of someone taking part while the session runs. */
function LivePage({
  left,
  handedIn = false,
  away: position,
}: {
  left: number;
  handedIn?: boolean;
  away?: ReturnType<typeof away>;
}) {
  return (
    <Page name="live" away={position}>
      <div className="film-box film-status">
        {!position && <Ring share={left / 45} value={left} unit="min" />}
        <span>
          <span className="film-over" data-live="">
            Sesja trwa
          </span>
          <strong>Zostało {left} min</strong>
          <span className="film-note">
            Oddane zadania: {handedIn ? 1 : 0} z 1
          </span>
        </span>
      </div>
      <strong>Zadania</strong>
      <span className="film-task" data-done={handedIn || undefined}>
        <i data-tone="3">1</i>
        {taskName}
        {handedIn ? (
          <b>
            <Icon name="checkCircle" /> Oddane
          </b>
        ) : (
          <b>
            <span>
              Otwórz<Wide> edytor</Wide>
            </span>
            <Icon name="arrowRight" />
          </b>
        )}
      </span>
    </Page>
  );
}

export function JoinScene({ step }: { step: number }) {
  return (
    <>
      <LobbyHead title="Dołącz do lobby" away={away(step, 0, 5)}>
        Wpisz kod albo wklej link otrzymany od prowadzącego.
      </LobbyHead>
      <LobbyHead
        title={lobbyName}
        state={step >= 6 ? 'live' : 'waiting'}
        away={away(step, 5)}
      >
        Uczestniczysz · Java<Wide> · 45 min</Wide>
      </LobbyHead>
      <div className="film-sheet">
        <Page name="join" away={away(step, 0, 5)}>
          <span className="film-over">Kod zaproszenia</span>
          <span className="film-track" data-point="track">
            {step >= 2 ? (
              <CodeTiles
                text={lobbyCode}
                className="film-tiles film-tiles-typed"
              />
            ) : (
              <CodeTiles text="········" className="film-tiles film-dots" />
            )}
          </span>
          <span className="film-note">
            Osiem znaków. Wielkość liter nie ma znaczenia.
          </span>
          <span
            className="film-button"
            data-point="join"
            data-quiet={step < 3 || undefined}
          >
            Dołącz <Icon name="arrowRight" />
          </span>
          <span className="film-row film-seen">
            <span className="film-note">Prowadzący zobaczy Cię tak:</span>
            <PersonChip of="ola" numbered />
          </span>
        </Page>
        <Page name="wait" away={away(step, 5, 6)}>
          <div className="film-box">
            <span className="film-wait-mark" />
            <strong>Czekasz na start</strong>
            <span className="film-note">
              Prowadzący rozpocznie sesję. Zadania otworzą się tu same.
            </span>
            <span className="film-row film-others">
              <span>
                {/* As in the lobby: how many wait, not who. */}
                {arriving.map((id) => (
                  <Avatar key={id} of={id} nameless />
                ))}
              </span>
              Czekasz z 4 osobami
            </span>
          </div>
        </Page>
        <LivePage left={45} away={away(step, 6)} />
      </div>
    </>
  );
}

const written = 'best = Math.m';
const tests = [
  'Same dodatnie',
  'Same ujemne',
  'Jeden element',
  'Długa tablica',
];
const solution = [
  'static int maxSum(int[] nums) {',
  '    int best = nums[0], sum = 0;',
  '    for (int n : nums) {',
  '        sum = Math.max(sum + n, n);',
  '        best = Math.max(best, sum);',
  '    }',
  '    return best;',
  '}',
];

function TaskText() {
  return (
    <div className="film-panel film-text">
      <span className="film-panel-bar">
        <span className="film-tab">
          <Icon name="file" /> Treść zadania
        </span>
      </span>
      <strong>{taskName}</strong>
      <p>Znajdź największą sumę kolejnych elementów tablicy.</p>
      <span className="film-label">Metoda do uzupełnienia</span>
      <span className="film-example">
        <CodeLine>{'int maxSum(int[] nums)'}</CodeLine>
      </span>
      <span className="film-label">Przykład</span>
      <span className="film-example">
        <small>Wejście</small>
        <span>
          [-2, 1, -3, <mark>4, -1, 2</mark>]
        </span>
        <small>Wynik</small>
        <span>5</span>
      </span>
    </div>
  );
}

export function SolveScene({ step }: { step: number }) {
  const running = step === 6;
  const lines = solution.map((line, index) =>
    index === 4 && step < 3 ? (
      <span className="home-code-line" key={index}>
        {'        '}
        {step === 0 ? (
          <span className="film-caret" />
        ) : (
          <Typed text={written} writing gap={75} />
        )}
        {step === 2 && (
          <span className="film-hints">
            {['max(int a, int b)', 'min(int a, int b)', 'multiplyExact(…)'].map(
              (hint) => (
                <span key={hint}>
                  <i>m</i>
                  <b>m</b>
                  {hint.slice(1)}
                </span>
              ),
            )}
          </span>
        )}
      </span>
    ) : (
      <CodeLine key={index}>{line}</CodeLine>
    ),
  );
  return (
    <>
      <div className="film-screen" data-away={away(step, 0, 12)}>
        <span className="film-top">
          <span className="film-top-pill film-back">
            <Icon name="arrowLeft" /> Wyjdź do lobby
          </span>
          <span className="film-top-pill film-timer">
            <i>
              <Icon name="clock" />
            </i>
            <b>31:08</b> <Wide>{taskName}</Wide>
          </span>
          {/* It lights up under the pointer; till then the page's own button is the one lit. */}
          <span
            className="film-button"
            data-point="submit"
            data-quiet={step < 9 || undefined}
          >
            <Icon name="send" /> Oddaj rozwiązanie
          </span>
        </span>
        <div className="film-panels">
          <TaskText />
          <EditorPanel
            lines={lines}
            beside={
              <>
                <span className="film-saved">Kod zapisany</span>
                <span className="film-run" data-point="run">
                  <Icon name="play" /> Run
                </span>
              </>
            }
            under={
              <div className="film-output" data-away={away(step, 6)}>
                <span className="film-row">
                  <b>Testy publiczne</b>
                  {running && <span>Uruchamianie…</span>}
                  {step >= 7 && (
                    <span className="film-passed" style={at(4 * 320)}>
                      <Icon name="check" /> 4 testy zaliczone
                    </span>
                  )}
                </span>
                {step >= 7 &&
                  tests.map((test, index) => (
                    <span
                      key={test}
                      className="film-passed"
                      style={at(index * 320)}
                    >
                      <Icon name="check" /> {test}
                    </span>
                  ))}
              </div>
            }
          />
        </div>
        <div className="film-veil" data-away={away(step, 10)}>
          <div className="film-dialog">
            <strong>Oddać rozwiązanie?</strong>
            <span className="film-note">
              Możesz oddać to zadanie tylko raz. Kod zobaczy prowadzący.
            </span>
            <span className="film-row">
              <span className="film-pill">Wróć do edytora</span>
              <span className="film-button" data-point="send">
                Oddaj rozwiązanie
              </span>
            </span>
          </div>
        </div>
      </div>
      <div className="film-screen" data-away={away(step, 12)}>
        <LobbyHead title={lobbyName} state="live">
          Uczestniczysz · Java<Wide> · 45 min</Wide>
        </LobbyHead>
        <div className="film-sheet">
          <LivePage left={30} handedIn away={away(step, 12)} />
        </div>
      </div>
    </>
  );
}

const ranking = [
  { id: 'ola', place: 1, speed: 128, note: '28% szybciej', ms: 322 },
  { id: 'maja', place: 1, speed: 125, note: '25% szybciej', ms: 330 },
  { id: 'ewa', place: 3, speed: 97, note: 'podobnie szybko', ms: 425 },
  { id: 'kuba', place: 4, speed: 71, note: '29% wolniej', ms: 580 },
] as const;

export function ResultsScene({ step }: { step: number }) {
  return (
    <>
      <div className="film-screen" data-away={away(step, 0, 4)}>
        <LobbyHead title={lobbyName} state="ended">
          Prowadzisz · Java<Wide> · 45 min</Wide>
        </LobbyHead>
        <div className="film-sheet">
          <div className="film-scroll" data-at={Math.min(step, 2)}>
            <section>
              <div className="film-box film-status">
                <Ring share={4 / 5} value={4} unit="z 5" />
                <span>
                  <span className="film-over" data-live="">
                    Wyniki sesji
                  </span>
                  <strong>Zadanie zaliczyły 4 osoby</strong>
                  <span className="film-share">
                    <i />
                    <i />
                  </span>
                  <span className="film-legend">
                    <span>Zaliczone 4</span>
                    <span>Niezaliczone 1</span>
                  </span>
                </span>
              </div>
            </section>
            <section>
              <strong>Ranking szybkości</strong>
              <span className="film-note">
                Pierwsze miejsce dzielą 2 osoby: żadna nie była wyraźnie szybsza
                od drugiej.
              </span>
              <div className="film-box film-chart">
                <span className="film-level">100%</span>
                {ranking.map(({ id, place, speed }, index) => (
                  <Fragment key={id}>
                    <span className="film-bar" data-person={id}>
                      {step >= 1 && (
                        <>
                          <b style={at(350 + index * 120)}>{speed}%</b>
                          <i
                            style={{
                              height: `${speed / 1.28}%`,
                              ...at(250 + index * 120),
                            }}
                          />
                        </>
                      )}
                    </span>
                    <span className="film-bar-name">
                      <PersonName of={id} part="first" />
                    </span>
                    {ranking[index - 1]?.place !== place && (
                      <span className="film-place" data-place={place}>
                        {place === 1 && <Icon name="star" />}
                        {place}. miejsce{place === 1 && ' ex aequo'}
                      </span>
                    )}
                  </Fragment>
                ))}
              </div>
            </section>
            <section>
              <div className="film-box film-list">
                {ranking.map(({ id, place, speed, note, ms }) => (
                  <span
                    key={id}
                    data-point={id === 'ola' ? 'person' : undefined}
                    data-chosen={(id === 'ola' && step >= 3) || undefined}
                  >
                    <i data-place={place}>{place}</i>
                    <Avatar of={id} />
                    <PersonName of={id} />
                    <span className="film-note">{note}</span>
                    <b>
                      {speed}% <small>{ms} ms</small>
                    </b>
                    <Icon name="arrowRight" />
                  </span>
                ))}
              </div>
              <span className="film-label">Bez miejsca w rankingu</span>
              <div className="film-box film-list">
                <span>
                  <i data-failed="">
                    <Icon name="close" />
                  </i>
                  <Avatar of="tomek" />
                  <PersonName of="tomek" />
                  <span className="film-tests">
                    {Array.from({ length: 8 }, (_, test) => (
                      <i key={test} data-passed={test < 6 || undefined} />
                    ))}
                  </span>
                  <span className="film-count">6 z 8 testów</span>
                  <Icon name="arrowRight" />
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>
      <div className="film-screen" data-away={away(step, 4)}>
        <span className="film-top">
          <span className="film-top-pill film-back">
            <Icon name="arrowLeft" /> Wróć do wyników
          </span>
          <span className="film-whose">
            <Avatar of="ola" />
            <span>
              <PersonName of="ola" />
              <small>
                Nr indeksu <PersonName of="ola" part="number" />
              </small>
            </span>
          </span>
          <span className="film-top-pill film-good">
            <Icon name="checkCircle" /> Zaliczone
          </span>
        </span>
        <div className="film-panels">
          <TaskText />
          <EditorPanel
            icon="lock"
            lines={solution.map((line, index) => (
              <CodeLine key={index}>{line}</CodeLine>
            ))}
            beside={<span className="film-note">Tylko do odczytu</span>}
            under={
              <div className="film-output film-grade">
                <span className="film-row">
                  <b>Ocena</b>
                  <span className="film-passed">
                    <Icon name="check" /> 8 z 8 testów
                  </span>
                  <span>322 ms</span>
                  <span>1. miejsce z 4, ex aequo</span>
                </span>
              </div>
            }
          />
        </div>
      </div>
    </>
  );
}
