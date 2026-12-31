import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Icon } from '../../../shared/components/Icon';
import { glideTo } from '../../scrollToSection';
import { bindShortWords } from '../../../shared/polishText';
import { narrowScreen } from '../../../features/workspace/editorFont';
import { Code } from './Code';
import { wantsStill } from './motion';
import {
  middleTime,
  speedPairs,
  type Answer,
  type Side,
  type SpeedPair,
} from './speedPairs';
import { Turning } from './Turning';

const sides = ['left', 'right'] as const;
/** Before the first round (the words beside turn first) and between two: slow enough to follow. */
const firstMs = 320;
const roundMs = 420;
/** After the last round: its row and the middle times are drawn, then come the words. */
const verdictMs = 620;
/** The old pair fades out before the next one comes (home.css, data-leaves). */
const leaveMs = 200;
/** Room left over the codes under the page's header. */
const headerRoom = narrowScreen ? 72 : 96;
/** Room for the times written under the chart. */
const scaleRoom = 32;

const written = (time: number) =>
  new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: time < 10 ? 2 : 0,
    maximumFractionDigits: time < 10 ? 2 : 0,
  }).format(time);

const winner = (round: Record<Side, number>): Side =>
  round.left < round.right ? 'left' : 'right';

/** Every round is a row: two dots on one time axis, the one more to the left was faster. */
function Rounds({ pair, shown }: { pair: SpeedPair; shown: number }) {
  const { from, to, ticks } = pair.axis;
  const at = (time: number) => `${((time - from) / (to - from)) * 100}%`;
  const all = shown >= pair.rounds.length;
  // Their one label stands at the line more to the right, free of the other.
  const later: Side =
    middleTime(pair, 'left') > middleTime(pair, 'right') ? 'left' : 'right';
  return (
    <div
      className="home-rounds"
      data-played={shown ? '' : undefined}
      role="img"
      aria-label={
        all
          ? `Czasy ośmiu rund w milisekundach. ${pair.rounds.map((round, index) => `Runda ${index + 1}: ${sides.map((side) => `${pair.names[side]} ${written(round[side])}`).join(', ')}`).join('. ')}.`
          : 'Miejsce na czasy ośmiu rund'
      }
    >
      <div className="home-rounds-plot">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="home-rounds-tick"
            style={{ left: at(tick) }}
          >
            <small>{tick.toLocaleString('pl-PL')} ms</small>
          </span>
        ))}
        {all &&
          sides.map((side) => (
            <span
              key={side}
              className="home-rounds-middle"
              data-side={side}
              style={{ left: at(middleTime(pair, side)) }}
            >
              {side === later && <small>środkowe czasy</small>}
            </span>
          ))}
        {pair.rounds.map((round, index) => {
          const first = winner(round);
          const low = Math.min(round.left, round.right);
          const high = Math.max(round.left, round.right);
          return (
            <span
              key={index}
              className="home-round"
              data-shown={index < shown ? '' : undefined}
              data-won={first}
            >
              <i
                style={
                  {
                    left: at(low),
                    width: `${((high - low) / (to - from)) * 100}%`,
                  } as CSSProperties
                }
              />
              {sides.map((side) => (
                <b
                  key={side}
                  data-side={side}
                  data-first={side === first ? '' : undefined}
                  style={{ left: at(round[side]) }}
                />
              ))}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * „Ranking”: guess first, then watch the measurement, round after round. In one pair the longer code
 * wins, in the other two codes that look the same are far apart („Będzie remis” is the trap there).
 */
export function SpeedGuess() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Answer>();
  /** The rounds in sight; one more step, a breath after the last, brings the verdict. */
  const [shown, setShown] = useState(0);
  const [leaves, setLeaves] = useState(false);
  const codes = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const pair = speedPairs[index]!;
  const total = pair.rounds.length;
  const last = index === speedPairs.length - 1;
  const done = shown > total;

  useEffect(() => {
    if (!picked || shown > total) return;
    const timer = window.setTimeout(
      () => setShown(shown + 1),
      shown === 0 ? firstMs : shown === total ? verdictMs : roundMs,
    );
    return () => window.clearTimeout(timer);
  }, [picked, shown, total]);

  useEffect(() => {
    if (!leaves) return;
    const timer = window.setTimeout(
      () => {
        setLeaves(false);
        setIndex((now) => (now + 1) % speedPairs.length);
        setPicked(undefined);
        setShown(0);
      },
      wantsStill() ? 0 : leaveMs,
    );
    return () => window.clearTimeout(timer);
  }, [leaves]);

  // „Druga para” goes away with the answer: the new codes, once here, take the focus.
  const before = useRef(index);
  useEffect(() => {
    if (before.current === index) return;
    before.current = index;
    codes.current?.focus({ preventScroll: true });
  }, [index]);

  const pick = (answer: Answer) => {
    if (picked) return;
    setPicked(answer);
    if (wantsStill()) setShown(total + 1);
  };
  // On a phone the chart comes only now (home.css), under both codes: brought into sight with what it measures.
  const seePicked = useEffectEvent(() => {
    const chart = codes.current?.parentElement?.querySelector('.home-rounds');
    if (!chart) return;
    const { top, bottom } = chart.getBoundingClientRect();
    // There the score and the verdict come under the chart: it goes right under the header, to leave them room.
    if (side.current && side.current.getBoundingClientRect().top >= bottom) {
      if (Math.abs(top - headerRoom) > 8)
        glideTo(window.scrollY + top - headerRoom);
      return;
    }
    const below = bottom + scaleRoom - window.innerHeight;
    if (below > 0) glideTo(window.scrollY + Math.min(below, top - headerRoom));
  });
  useEffect(() => {
    if (picked) seePicked();
  }, [picked]);
  // On a low screen the verdict still ends under its edge: the page goes on just so far, the score staying in sight,
  // unless the person has gone elsewhere meanwhile.
  useEffect(() => {
    const box = side.current;
    const chart = codes.current?.parentElement?.querySelector('.home-rounds');
    if (!done || !box || !chart) return;
    const { top, bottom } = box.getBoundingClientRect();
    const under = top >= chart.getBoundingClientRect().bottom;
    const below = bottom - window.innerHeight;
    if (under && below > 0 && top > headerRoom && top < window.innerHeight)
      glideTo(window.scrollY + Math.min(below, top - headerRoom));
  }, [done]);
  const next = () => {
    if (leaves) return;
    setLeaves(true);
    // The codes come into view while the old ones fade, not in one jump.
    const above = codes.current!.getBoundingClientRect().top - headerRoom;
    if (above < 0) glideTo(window.scrollY + above);
  };
  const round = Math.min(total, shown + 1);
  const won = (side: Side) =>
    pair.rounds.slice(0, shown).filter((round) => winner(round) === side)
      .length;

  return (
    <div
      className="home-guess"
      data-picked={picked}
      data-leaves={leaves || undefined}
    >
      <div
        className="home-guess-codes"
        key={index}
        ref={codes}
        tabIndex={-1}
        role="group"
        aria-labelledby="ranking-title"
      >
        {sides.map((side) => (
          <figure
            key={side}
            data-side={side}
            data-mine={picked === side ? '' : undefined}
            data-best={done && pair.answer === side ? '' : undefined}
          >
            <figcaption id={`guess-${side}`}>{pair.names[side]}</figcaption>
            <pre>
              <Code lines={pair.codes[side]} />
            </pre>
            <button
              type="button"
              aria-describedby={`guess-${side}`}
              aria-pressed={picked === side}
              disabled={Boolean(picked) && picked !== side}
              onClick={() => pick(side)}
            >
              <Turning words={picked === side ? 'Twój typ' : 'Stawiam na to'} />
            </button>
          </figure>
        ))}
        <button
          type="button"
          className="home-guess-same"
          aria-pressed={picked === 'same'}
          disabled={Boolean(picked) && picked !== 'same'}
          onClick={() => pick('same')}
        >
          <Turning
            words={picked === 'same' ? 'Twój typ: remis' : 'Będzie remis'}
          />
        </button>
      </div>

      <div className="home-guess-result">
        <Rounds key={index} pair={pair} shown={shown} />
        <div className="home-guess-side" ref={side}>
          <p className="home-score" aria-hidden="true">
            <span data-side="left" key={`${index}-left-${won('left')}`}>
              {won('left')}
            </span>
            <i>:</i>
            <span data-side="right" key={`${index}-right-${won('right')}`}>
              {won('right')}
            </span>
          </p>
          {/* All in one place: the words before go out while the next ones come in. */}
          <div className="home-guess-words" aria-live="polite">
            <p className="home-guess-note" data-now={picked ? undefined : ''}>
              Każdy wiersz wykresu to jedna runda. Kropka bardziej z&nbsp;lewej
              była szybsza.
            </p>
            <p
              className="home-guess-note"
              data-now={picked && !done ? '' : undefined}
            >
              Runda <span key={round}>{round}</span> z {total}
            </p>
            {done && (
              <div className="home-guess-why">
                <h3>
                  {picked === pair.answer ? 'Masz rację. ' : 'A jednak nie. '}
                  {pair.verdict}
                </h3>
                <p>{bindShortWords(pair.why)}</p>
              </div>
            )}
          </div>
          {done && (
            <div className="home-guess-next">
              <button type="button" onClick={next}>
                {last ? 'Jeszcze raz' : 'Druga para'}
                <Icon name={last ? 'rerun' : 'arrowRight'} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
