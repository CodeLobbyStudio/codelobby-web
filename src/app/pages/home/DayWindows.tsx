import { useEffect, useState } from 'react';
import { Icon } from '../../../shared/components/Icon';
import { classmates, comes, tests, unread } from './classmates';
import { useOnScreen, wantsStill } from './motion';
import { edgeOf } from './useSplit';
import { Turning } from './Turning';

/** The first comes almost at once, so one sees that this window lives… */
const firstMs = 600;
/** …then one after another: time enough to read what has come. */
const mailMs = 2600;
/** With less of the grey day than this (percent of the picture) its mails cannot be read. */
const readable = 35;

/**
 * The grey day's window: mail that keeps coming while one looks at it, each in its sender's row, so
 * the people stay across from themselves in the results. It ends when everyone has written it all.
 */
export function MailWindow() {
  // The name of the one who writes first. (Of the whole window the edge may cover any part.)
  const [first, seen] = useOnScreen<HTMLElement>({ margin: '0px 0px -5%' });
  const [still] = useState(wantsStill);
  const [come, setCome] = useState(0);
  const runs = seen && !still && come < comes.length;

  useEffect(() => {
    if (!runs) return;
    const days = first.current!.closest<HTMLElement>('.home-days');
    let timer = 0;
    const wait = (ms: number) => {
      timer = window.setTimeout(() => {
        const read = edgeOf(days) > readable;
        if (read) setCome((so) => so + 1);
        wait(read ? mailMs : firstMs);
      }, ms);
    };
    wait(firstMs);
    return () => window.clearTimeout(timer);
  }, [runs, first]);

  const written = comes.slice(0, come);
  return (
    <div className="home-window" data-kind="grey">
      <p className="home-window-title">
        Poczta
        <span>
          <Turning words={String(unread + come)} /> nieprzeczytanych
        </span>
      </p>
      <ul>
        {classmates.map(({ name, mails }, person) => {
          const more = written.filter((who) => who === person).length;
          const { text, at, clip } = mails[more]!;
          return (
            <li key={name}>
              <i key={more} data-new={more ? '' : undefined} />
              <strong ref={person === comes[0] ? first : undefined}>
                {name}
                {more > 0 && <em>{more + 1}</em>}
              </strong>
              <span className="home-window-words">
                <Turning words={text} />
              </span>
              <span className="home-window-clip">
                {clip && <Icon name="clip" />}
              </span>
              <small>{at}</small>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The other day's window: the lobby's results, calm, with a word on what the mails were about. */
export function ResultsWindow() {
  return (
    <div className="home-window" data-kind="day">
      <p className="home-window-title">
        <b>
          Kolokwium<span> z&nbsp;algorytmów</span>
        </b>
        <span>
          <Icon name="check" /> oddało 19 z&nbsp;19, 0&nbsp;maili
        </span>
      </p>
      <ul>
        {classmates.map(({ name, note, passed, place, time }) => (
          <li key={name}>
            <b data-place={place}>{place ?? '–'}</b>
            <strong>{name}</strong>
            <span className="home-window-words">{note}</span>
            <span
              className="home-window-tests"
              role="img"
              aria-label={`${passed} z ${tests} testów`}
            >
              {Array.from({ length: tests }, (_, test) => (
                <i key={test} data-passed={test < passed ? '' : undefined} />
              ))}
            </span>
            <small>{time ?? `${passed} z ${tests}`}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
