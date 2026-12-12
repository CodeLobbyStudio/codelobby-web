import type { CSSProperties } from 'react';
import { Icon } from '../../shared/components/Icon';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { reviewMorph } from '../../app/pages/profile/taskMorph';
import {
  milliseconds,
  percent,
  tinyName,
  type Measured,
  type Place,
  type RankingView,
  type ResultLink,
} from './resultsModel';
import { isNumberedReference } from './lobbyApi';

/** Someone without a place: failed tests, still being checked, or nothing handed in. */
export type OutsideRow = {
  key: string;
  name: string;
  detail?: string;
  /** The verdict in a word or two: "Błędna odpowiedź", "Nie otwarto zadania"… */
  verdict?: string;
  /** How many of the tests passed, when they ran. */
  tests?: { passed: number; total: number };
  tone: 'passed' | 'failed' | 'pending' | 'none';
  link?: ResultLink;
};

/** A name with the student number under it; for the host, a link to the code. */
function Who({
  name,
  detail,
  link,
}: {
  name: string;
  detail?: string;
  link?: ResultLink;
}) {
  const content = (
    <>
      <strong>{name}</strong>
      {detail && <small>{detail}</small>}
    </>
  );
  return link ? (
    <TransitionLink
      className="outcome-who"
      to={link.to}
      state={link.state}
      ahead={link.ahead}
      transition={reviewMorph}
      aria-label={`${name}${detail ? `, ${detail}` : ''}: otwórz kod`}
    >
      {content}
    </TransitionLink>
  ) : (
    <span className="outcome-who">{content}</span>
  );
}

/** What a row needs to open its solution out of itself and to be found on the way back. */
function opens(link?: ResultLink) {
  return {
    id: link?.id,
    'data-link': link ? true : undefined,
    'data-opens': link ? '' : undefined,
    'data-recent': link?.recent || undefined,
  };
}

function MeasuredRow({
  item,
  place,
  first,
  last,
  scale,
}: {
  item: Measured;
  /** None for a reference solution. */
  place?: Place;
  /** The first and the last row of its place, or of the references: they share one card. */
  first: boolean;
  last: boolean;
  scale: number;
}) {
  return (
    <li
      {...opens(item.link)}
      className="outcome-row"
      data-kind={item.kind}
      data-first={first || undefined}
      data-last={last || undefined}
      data-mine={item.mine || undefined}
      style={
        {
          '--tone': item.tone,
          '--w': `${Math.min(item.speed / scale, 1) * 100}%`,
        } as CSSProperties
      }
    >
      {place && (
        <span className="outcome-place" data-medal={place.medal}>
          <span className="sr-only">Miejsce </span>
          {place.place}
          {place.people.length > 1 && (
            <span className="sr-only"> ex aequo</span>
          )}
        </span>
      )}
      <span className="outcome-avatar" aria-hidden="true">
        {item.kind === 'person' && item.tiny}
      </span>
      <Who
        name={item.name}
        // One saved without a name is called „Wzorzec 1” already.
        detail={
          item.kind !== 'reference'
            ? item.detail
            : isNumberedReference(item.name)
              ? undefined
              : 'Wzorzec'
        }
        link={item.link}
      />
      <span className="outcome-words">{item.words}</span>
      <span className="outcome-pace">
        <strong>{percent(item.speed)}</strong>{' '}
        <small>{milliseconds(item.cpuMs)}</small>
      </span>
      <span className="outcome-bar" aria-hidden="true" />
      {item.link && <Icon name="arrowRight" className="outcome-go" />}
    </li>
  );
}

/**
 * The ranking in full, a person a row: the place on a tile like the lobby's tasks, the person's
 * circle in the colour of their bar, how fast in words and as a share of the reference solution's
 * speed (more is faster), and the time under it. Who shares a place shares a card. The reference
 * solutions come last, with no place. Where the chart does not fit every row has its own bar.
 */
export function RankingTable({
  view: { places, references },
  label,
}: {
  view: RankingView;
  label: string;
}) {
  const scale = Math.min(
    300,
    Math.max(
      100,
      ...places.flatMap(({ people }) => people.map(({ speed }) => speed)),
      ...references.map(({ speed }) => speed),
    ),
  );
  const rows = (items: Measured[], place?: Place) =>
    items.map((item, index) => (
      <MeasuredRow
        key={item.key}
        item={item}
        place={place}
        first={index === 0}
        last={index === items.length - 1}
        scale={scale}
      />
    ));
  return (
    <ol className="outcome-rows" aria-label={label}>
      {places.flatMap((place) => rows(place.people, place))}
      {rows(references)}
    </ol>
  );
}

/** What happened to a solution without a place, in the order they are listed. */
const outcomes = [
  { tone: 'passed', name: 'Zaliczone', mark: 'check' },
  { tone: 'pending', name: 'Sprawdzane', mark: 'clock' },
  { tone: 'failed', name: 'Niezaliczone', mark: 'close' },
  { tone: 'none', name: 'Bez rozwiązania', mark: 'minus' },
] as const;

/** From this many tests on they are one bar, not a cell each. */
const manyTests = 25;

/** The tests of one solution, a cell each: green passed, pale pink not. */
function Tests({ passed, total }: { passed: number; total: number }) {
  return (
    <span
      className="outcome-tests"
      data-many={total >= manyTests || undefined}
      aria-hidden="true"
      style={{ '--passed': passed, '--total': total } as CSSProperties}
    />
  );
}

/**
 * Everyone without a place, in the same rows as the ranking: a mark for what happened, who, the
 * tests as cells with how many passed, and the verdict. The closest to passing come first, those
 * who handed nothing in last. Each name appears once on the page.
 */
export function OutsideTable({
  title,
  note,
  rows,
}: {
  title: string;
  note?: string;
  rows: OutsideRow[];
}) {
  if (!rows.length) return null;
  // Nothing to open and nothing to compare: names in one line, not a row for each.
  const without = rows.filter(({ tone }) => tone === 'none');
  const listed = rows.filter(({ tone }) => tone !== 'none');
  return (
    <section className="outcome-part" aria-label={title}>
      <header className="outcome-part-head">
        <h4>{title}</h4>
        {note && <p>{note}</p>}
      </header>
      {listed.length > 0 && (
        <ul className="outcome-rows">
          {outcomes.flatMap(({ tone, name, mark }) =>
            listed
              .filter((row) => row.tone === tone)
              .map(({ key, tests, verdict = name, ...row }, index, group) => (
                <li
                  key={key}
                  {...opens(row.link)}
                  className="outcome-row"
                  data-kind="outside"
                  data-first={index === 0 || undefined}
                  data-last={index === group.length - 1 || undefined}
                >
                  <span className="outcome-place" data-mark={tone}>
                    <Icon name={mark} />
                  </span>
                  <span className="outcome-avatar" aria-hidden="true">
                    {tinyName(row.name)}
                  </span>
                  <Who name={row.name} detail={row.detail} link={row.link} />
                  {tests && (
                    <span className="outcome-tested">
                      <Tests {...tests} />
                      <small>
                        {tests.passed} z {tests.total}
                        <span> {tests.total === 1 ? 'testu' : 'testów'}</span>
                      </small>
                    </span>
                  )}
                  <strong className="outcome-verdict">{verdict}</strong>
                  {row.link && (
                    <Icon name="arrowRight" className="outcome-go" />
                  )}
                </li>
              )),
          )}
        </ul>
      )}
      {without.length > 0 && (
        <dl className="outcome-without">
          {[...new Set(without.map(({ verdict }) => verdict))].map(
            (verdict) => (
              <div key={verdict}>
                <dt>{verdict}</dt>
                <dd>
                  {without
                    .filter((row) => row.verdict === verdict)
                    .map(({ name }) => name)
                    .join(', ')}
                </dd>
              </div>
            ),
          )}
        </dl>
      )}
    </section>
  );
}
