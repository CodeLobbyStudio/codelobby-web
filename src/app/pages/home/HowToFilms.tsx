import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { Icon } from '../../../shared/components/Icon';
import { bindShortWords } from '../../../shared/polishText';
import { narrowScreen } from '../../../features/workspace/editorFont';
import { FilmPointer } from './FilmPointer';
import { films } from './films';
import { useOnScreen, wantsStill } from './motion';
import './films.css';

const lengthOf = (film: number, steps = films[film]!.steps.length) =>
  films[film]!.steps.slice(0, steps).reduce((sum, { ms }) => sum + ms, 0);
const lastStep = (film: number) => films[film]!.steps.length - 1;
/** What the first film stands on with reduced motion: the code with its tests passed. */
const stillStep = films[0]!.parts[2]!.from - 1;
/**
 * One thing after another: the dawn, then the films. Until then the first one stands, and the
 * heading can be read; whoever moves the page starts it sooner.
 */
const quietMs = 3400;

/** A film being played, from the step it was opened at. */
type Take = {
  id: number;
  film: number;
  from: number;
  step: number;
  /** Its picture: a new one comes in over the one before. */
  scene: number;
  /** How it comes in: another screen, or the same one at another moment (the first one is just there). */
  comes?: 'other' | 'same';
  /** From the left. */
  back?: boolean;
};

/** A film opened at a step, over those played till now. */
function opened(all: readonly Take[], film: number, from: number) {
  const last = all.at(-1)!;
  const next = { id: last.id + 1, film, from, step: from };
  const { turnsAt, scrolls } = films[film]!;
  const same = film === last.film && from < turnsAt === last.step < turnsAt;
  if (same && scrolls) return [...all.slice(0, -1), { ...last, ...next }];
  const take: Take = {
    ...next,
    scene: next.id,
    comes: same ? 'same' : 'other',
    back: film === last.film && from < last.step,
  };
  return [...all.slice(-3), take];
}

/** The line under a film's name: it fills as the film goes and glides to a part opened by hand. */
function FilmProgress({ take, runs }: { take?: Take; runs: boolean }) {
  const line = useRef<HTMLElement>(null);
  const filling = useRef<Animation>(undefined);
  const { id, film = 0, from = 0 } = take ?? {};
  const shown = useRef<number>(undefined);

  useLayoutEffect(() => {
    const bar = line.current;
    // Without animations (tests) there is nothing to glide.
    if (id === undefined || !bar?.animate || wantsStill()) {
      shown.current = undefined;
      return;
    }
    const whole = lengthOf(film);
    const done = lengthOf(film, from);
    const glide = Math.min(420, whole - done);
    const now =
      shown.current === undefined
        ? done / whole
        : new DOMMatrixReadOnly(getComputedStyle(bar).transform).a;
    shown.current = id;
    filling.current?.cancel();
    filling.current = bar.animate(
      [
        {
          transform: `scaleX(${now})`,
          easing: 'cubic-bezier(0.3, 0, 0.2, 1)',
        },
        {
          transform: `scaleX(${(done + glide) / whole})`,
          offset: glide / (whole - done),
        },
        { transform: 'scaleX(1)' },
      ],
      { duration: whole - done, fill: 'both' },
    );
  }, [id, film, from]);

  // Stopped half way, it would be kept by the browser for good, and the whole page with it.
  useLayoutEffect(() => () => filling.current?.cancel(), []);

  useLayoutEffect(() => {
    const animation = filling.current;
    if (id === undefined || !runs) animation?.pause();
    else if (animation?.playState === 'paused') animation.play();
  }, [id, runs]);

  return (
    <span className="film-progress">
      <i ref={line} data-on={take ? '' : undefined} />
    </span>
  );
}

/**
 * Four short films of how things are done here, one story in a row. They play only on screen, one
 * after another and round again, whether they came by themselves or were opened by hand; the button
 * stops them. Each of a film's three parts can be opened with a click. With reduced motion they
 * stand still, each part on how it ends. The picture of the first one is the most work on the page:
 * until `filmed` its window stands without it.
 */
export function HowToFilms({
  filmed = true,
  onPause,
}: {
  filmed?: boolean;
  /** Its pause stops all that moves by itself at the top of the page, the mist too. */
  onPause?: (paused: boolean) => void;
}) {
  const id = useId();
  const [still] = useState(wantsStill);
  /** The film being played is the last one; those before it are still being covered by it. */
  const [takes, setTakes] = useState<readonly Take[]>(() => [
    { id: 0, scene: 0, film: 0, from: 0, step: still ? stillStep : 0 },
  ]);
  const [playing, setPlaying] = useState(!still);
  const [begun, setBegun] = useState(false);
  const [stage, onScreen] = useOnScreen<HTMLDivElement>({ share: 0.4 });
  const tabs = useRef<HTMLDivElement>(null);
  const lists = useRef<HTMLDivElement>(null);
  /** What is left of the step after a pause. */
  const left = useRef({ step: '', ms: 0 });
  const take = takes.at(-1)!;
  const { film, step } = take;
  const runs = playing && onScreen && begun;
  const paused = !playing && !still;
  const tellPaused = useEffectEvent((now: boolean) => onPause?.(now));
  useEffect(() => tellPaused(paused), [paused]);

  useEffect(() => {
    if (begun) return;
    const begin = () => setBegun(true);
    const timer = window.setTimeout(begin, quietMs);
    // Not the page put at its top as it comes in from a scrolled one: only the person's own move.
    const moved = () => {
      if (window.scrollY >= 8) begin();
    };
    window.addEventListener('scroll', moved, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', moved);
    };
  }, [begun]);

  useEffect(() => {
    if (!runs) return;
    const key = `${take.id}-${step}`;
    if (left.current.step !== key)
      left.current = { step: key, ms: films[film]!.steps[step]!.ms };
    const began = performance.now();
    const timer = window.setTimeout(() => {
      setTakes((all) =>
        step === lastStep(film)
          ? opened(all, (film + 1) % films.length, 0)
          : [...all.slice(0, -1), { ...all.at(-1)!, step: step + 1 }],
      );
    }, left.current.ms);
    return () => {
      window.clearTimeout(timer);
      left.current.ms -= performance.now() - began;
    };
  }, [runs, take.id, film, step]);

  // A pause stops everything where it is, the pointer on its way too. Not the coming in of a film
  // just opened: that answers a click.
  useLayoutEffect(() => {
    if (runs) return;
    const stopped = stage.current
      ?.getAnimations?.({ subtree: true })
      .filter(
        (animation) =>
          animation.playState === 'running' &&
          !(animation as CSSAnimation).animationName?.startsWith('film-enter'),
      );
    stopped?.forEach((animation) => animation.pause());
    return () =>
      stopped
        ?.filter(({ playState }) => playState === 'paused')
        .forEach((animation) => animation.play());
  }, [runs, take.id, filmed, stage]);

  // The list of parts one stands in gives way to the next film's: so does the focus.
  useLayoutEffect(() => {
    const all = lists.current;
    if (all?.contains(document.activeElement))
      all.children[film]
        ?.querySelector<HTMLElement>('[aria-current]')
        ?.focus({ preventScroll: true });
  }, [film]);

  function open(index: number, from = 0) {
    // Still, a part shows how it ends: the step before the next one begins.
    const next = films[index]!.parts.find((part) => part.from > from)?.from;
    const end = (next ?? lastStep(index) + 1) - 1;
    setTakes((all) =>
      still
        ? [{ ...take, id: take.id + 1, film: index, from: end, step: end }]
        : opened(all, index, from).map((one) =>
            one.id > take.id && index < film ? { ...one, back: true } : one,
          ),
    );
    setPlaying(!still);
    setBegun(true);
  }
  function onKeyDown(event: KeyboardEvent) {
    const side = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!side) return;
    event.preventDefault();
    const next = (film + side + films.length) % films.length;
    open(next);
    tabs.current?.querySelectorAll('button')[next]?.focus();
  }

  return (
    <div
      className="home-films"
      id="jak-to-dziala"
      tabIndex={-1}
      role="group"
      aria-label="Jak to działa"
    >
      <div
        className="film-switch"
        role="tablist"
        aria-label="Filmy"
        ref={tabs}
        onKeyDown={onKeyDown}
        style={{ '--now': film } as CSSProperties}
      >
        {films.map(({ title }, index) => (
          <button
            key={title}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={index === film}
            aria-controls={`${id}-film`}
            tabIndex={index === film ? 0 : -1}
            onClick={() => open(index)}
          >
            {title}
            <FilmProgress
              take={index === film ? take : undefined}
              runs={runs}
            />
          </button>
        ))}
      </div>
      {/* Two boxes: as the page comes in, the outer one opens over what is in the inner one (home.css). */}
      <div
        className="film-body"
        role="tabpanel"
        id={`${id}-film`}
        aria-labelledby={`${id}-tab-${film}`}
      >
        <div className="film-inside">
          <p className="sr-only">{films[film]!.about}</p>
          {/* A click on the picture stops it and lets it go on, as in any player: on a phone the button
            under it is off the screen. For the keyboard and a screen reader there is the button. */}
          <div
            className="film-stage"
            ref={stage}
            aria-hidden="true"
            data-paused={paused || undefined}
            onClick={still ? undefined : () => setPlaying(!playing)}
          >
            {(filmed ? takes : []).map((one) => {
              const { scene: Scene, steps } = films[one.film]!;
              return (
                <div
                  key={one.scene}
                  className="film-scene"
                  data-comes={one.comes}
                  data-back={one.back || undefined}
                  onAnimationEnd={({ target, currentTarget }) => {
                    // It covers the ones before it now.
                    if (target === currentTarget)
                      setTakes((all) =>
                        all.slice(all.findIndex((t) => t.scene === one.scene)),
                      );
                  }}
                >
                  <Scene step={one.step} />
                  {!still && <FilmPointer steps={steps} step={one.step} />}
                </div>
              );
            })}
            {!still && (
              <span className="film-paused">
                <Icon name="play" />
              </span>
            )}
          </div>
          <div className="film-foot">
            <div className="film-parts" ref={lists}>
              {films.map(({ title, parts }, index) => {
                const on = index === film;
                const part = on
                  ? parts.filter(({ from }) => from <= step).length - 1
                  : 0;
                const ended = still && step === lastStep(film);
                return (
                  <ol
                    key={title}
                    aria-hidden={!on || undefined}
                    inert={!on}
                    style={{ '--now': part } as CSSProperties}
                  >
                    {parts.map(({ text, short, from }, at) => (
                      <li key={text}>
                        <button
                          type="button"
                          aria-current={on && at === part ? 'step' : undefined}
                          data-done={(on && (at < part || ended)) || undefined}
                          onClick={() => open(index, from)}
                        >
                          <span>
                            <b>{at + 1}</b>
                            <Icon name="check" />
                          </span>
                          {narrowScreen ? short : bindShortWords(text)}
                        </button>
                      </li>
                    ))}
                  </ol>
                );
              })}
            </div>
            {!still && (
              <button
                type="button"
                className="film-play"
                data-playing={playing || undefined}
                onClick={() => setPlaying(!playing)}
              >
                <Icon name="pause" />
                <Icon name="play" />
                <span className="sr-only">
                  {playing ? 'Zatrzymaj animacje' : 'Odtwarzaj dalej'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
