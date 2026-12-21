import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '../../../shared/components/Icon';
import { bindShortWords } from '../../../shared/polishText';
import { editorCode } from '../../../features/workspace/editorCode';
import { fetchEditorFiles } from '../../../features/workspace/editorFiles';
import { nextEditor } from '../../../features/workspace/javaEditorAhead';
import { EngineView, type Engine } from './EngineView';
import { firstReport } from './firstReport';
import {
  calm,
  useAtRest,
  useOnceLanded,
  useOnScreen,
  wantsStill,
} from './motion';
import { StillCode } from './StillCode';
import { lengthOf } from './tryBeats';
import { tryScripts } from './tryScripts';
import { Turning } from './Turning';

/** Its code could not be fetched (no connection, a newer version is out): the picture stays. */
function StillEditor({ onMissing }: { onMissing?: () => void }) {
  useEffect(() => onMissing?.(), [onMissing]);
  return <StillCode />;
}

/**
 * The heaviest thing on the page, in pieces: Monaco, what is built on it, what the first editor sets up, and
 * the editor being made. Each waits for a calm moment of its own, so a person who starts scrolling after the first
 * does not meet the others.
 */
const TryEditorLive = lazy(() =>
  editorCode()
    .then(() => calm())
    .then(() =>
      Promise.all([
        import('./TryEditorLive'),
        import('../../../features/workspace/editorParts'),
      ]),
    )
    .then(async ([live, { editorParts }]) => {
      for (const part of editorParts) {
        await calm();
        part();
      }
      await calm();
      nextEditor.make?.();
      await calm();
      return live;
    })
    .catch(() => ({ default: StillEditor })),
);

/** A part being shown; `count` tells one showing from the next. */
export type TryTake = {
  index: number;
  count: number;
  /** Asked for with a click: it is shown wherever the page stands. */
  asked?: boolean;
};

/**
 * „Edytor”: the lobby's own editor, without an account, and beside it what its engine knows about
 * the code. By itself it writes one piece of code to its end, and round again: each part shows what it
 * is good at and goes on from the one before, one sentence right under the code says what to look at.
 * This can be stopped, chosen, and left for one's own writing. It never takes the focus by itself. The
 * editor's code comes only when the page rests near the section (or when asked for), not for one who has gone past it; until
 * then a picture of the same code, in the same place, stands for it.
 */
export function TryEditor() {
  const [still] = useState(wantsStill);
  const [section, near] = useOnScreen<HTMLDivElement>({
    margin: '500px 0px',
  });
  // It goes on for as long as the code can be watched, also while the page is being moved.
  const [code, inSight] = useOnScreen<HTMLDivElement>({
    share: 0.6,
    keep: 0.3,
  });
  const [take, setTake] = useState<TryTake>({ index: 0, count: 0 });
  const [playing, setPlaying] = useState(!still);
  const [engine, setEngine] = useState<Engine>({ report: firstReport });
  /** Before it has begun the words under the code only say that it will. */
  const [begun, setBegun] = useState(false);
  /** The editor is there and shows a part: its line may fill. */
  const [live, setLive] = useState(false);
  /** Its code did not come: there is nothing to show or to write in until the page is reloaded. */
  const [missing, setMissing] = useState(false);
  const [noteMissing] = useState(() => () => setMissing(true));
  /** The visitor writes: how many times the code was made ready for it, 0 when they just clicked in. */
  const [own, setOwn] = useState<number>();
  // Fetched once the page rests near it, run once it rests again: running it holds the page a moment.
  const rested = useAtRest(near);
  const [fetched, setFetched] = useState(false);
  useEffect(() => {
    if (!rested) return;
    let gone = false;
    void fetchEditorFiles().then(() => {
      if (!gone) setFetched(true);
    });
    return () => {
      gone = true;
    };
  }, [rested]);
  const ready = useAtRest(fetched) || take.count > 0 || own !== undefined;
  const landed = useOnceLanded(inSight);
  const runs = playing && (landed || !!take.asked);
  const script = tryScripts[take.index]!;
  const [title, words] = missing
    ? [
        'Nie udało się wczytać edytora',
        'Odśwież stronę, żeby spróbować jeszcze raz.',
      ]
    : own !== undefined
      ? ['Teraz piszesz Ty', 'Wpisz best, postaw kropkę i zobacz, co podpowie.']
      : begun
        ? [script.title, script.words]
        : [
            'Ten sam edytor co w lobby',
            still
              ? 'Wybierz kropkę obok albo kliknij w kod i pisz.'
              : 'Zaraz sam pokaże, co potrafi.',
          ];

  function show(index: number, asked = false) {
    setTake(({ count }) => ({ index, count: count + 1, asked }));
    setBegun(true);
    setOwn(undefined);
  }
  function ask(index: number) {
    show(index, true);
    setPlaying(true);
    if (!inSight)
      code.current?.scrollIntoView?.({
        block: 'center',
        behavior: still ? 'auto' : 'smooth',
      });
  }
  function leave(count: number) {
    setOwn(count);
    setPlaying(false);
  }

  return (
    <>
      <div className="home-head">
        <h2 id="editor-title">
          Edytor z&nbsp;<span className="home-l">wł</span>asnym silnikiem Javy
        </h2>
        <div>
          <p>
            Podpowiada i&nbsp;podkreśla błędy po każdej literze. Na 6400
            zepsutych programach nie zgłosił ani jednego fałszywego błędu.
          </p>
        </div>
      </div>
      <div className="home-try" ref={section} data-away={!inSight || undefined}>
        <p className="home-try-file">
          <Icon name="file" /> Solution.java
          <span>Java 21</span>
        </p>
        <div className="home-try-body">
          <div className="home-try-code" ref={code}>
            {ready ? (
              <Suspense fallback={<StillCode />}>
                <TryEditorLive
                  take={take}
                  runs={runs}
                  own={own}
                  onReport={setEngine}
                  onBegin={() => {
                    setBegun(true);
                    setLive(true);
                  }}
                  onEnd={() => {
                    if (still) setPlaying(false);
                    else show((take.index + 1) % tryScripts.length);
                  }}
                  onTaken={() => leave(0)}
                  onMissing={noteMissing}
                />
              </Suspense>
            ) : (
              <StillCode />
            )}
          </div>
          <EngineView {...engine} />
        </div>
        <div className="home-try-foot">
          {/* Said aloud only when asked for: what plays by itself would talk over the page. */}
          <p aria-live={take.asked || own !== undefined ? 'polite' : 'off'}>
            <strong>
              <Turning words={title} />
            </strong>
            <Turning words={bindShortWords(words)} />
          </p>
          {!missing && (
            <>
              <div
                className="home-try-dots"
                role="group"
                aria-label="Co potrafi edytor"
              >
                {tryScripts.map((one, index) => (
                  <button
                    key={one.id}
                    type="button"
                    aria-label={one.title}
                    aria-current={
                      (own === undefined && index === take.index) || undefined
                    }
                    onClick={() => ask(index)}
                  >
                    {own === undefined && index === take.index && (
                      <i
                        key={take.count}
                        data-runs={(live && runs) || undefined}
                        style={
                          {
                            '--length': `${lengthOf(one, take.asked)}ms`,
                          } as CSSProperties
                        }
                      />
                    )}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="home-try-own"
                onClick={() => leave((own ?? 0) + 1)}
              >
                <Icon name="pencil" /> Napisz coś
              </button>
              {(!still || own !== undefined) && (
                <button
                  type="button"
                  className="home-try-play"
                  onClick={() => {
                    if (own !== undefined) ask(take.index);
                    else setPlaying(!playing);
                  }}
                >
                  <Icon name={playing ? 'pause' : 'play'} />
                  <span className="sr-only">
                    {playing ? 'Zatrzymaj pokaz' : 'Pokazuj dalej'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
