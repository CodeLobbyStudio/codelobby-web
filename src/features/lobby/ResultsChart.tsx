import { useState, type CSSProperties } from 'react';
import { useOpenWhenReady } from '../../app/pageTransition';
import { reviewMorph } from '../../app/pages/profile/taskMorph';
import { Icon } from '../../shared/components/Icon';
import {
  milliseconds,
  percent,
  toReference,
  type Measured,
  type RankingView,
} from './resultsModel';
import { isNumberedReference, referenceTitle } from './lobbyApi';

/**
 * How tall the chart goes: one solution many times faster than the reference must not flatten
 * everyone else. Its bar fades out at the top and its number says the rest.
 */
const tallest = 400;
/** From this many bars on there is room for initials and bare numbers only. */
const crowded = 13;

/**
 * From this many on the labels are shorter ("Ucz. 3", "1."), and a narrow window has no room for
 * the chart: each row carries its own bar there.
 */
const many = 10;

function Bar({
  item,
  height,
  index,
  dense,
  active,
  onActive,
}: {
  item: Measured;
  height: (speed: number) => string;
  index: number;
  dense: boolean;
  active: boolean;
  onActive: (key?: string) => void;
}) {
  const open = useOpenWhenReady();
  const { link } = item;
  return (
    <div
      className="outcome-chart-column"
      data-kind={item.kind}
      data-mine={item.mine || undefined}
      data-active={active || undefined}
      data-over={item.speed > tallest || undefined}
      style={
        {
          '--h': height(item.speed),
          '--tone': item.tone,
          '--i': index,
        } as CSSProperties
      }
      onMouseEnter={() => onActive(item.key)}
    >
      <div className="outcome-chart-space">
        <span className="outcome-chart-value" aria-hidden="true">
          {dense ? item.speed : percent(item.speed)}
        </span>
        <button
          type="button"
          className="outcome-chart-bar"
          data-link={link ? true : undefined}
          aria-label={`${item.kind === 'reference' && !isNumberedReference(item.name) ? 'Wzorzec ' : ''}${item.name}${item.detail ? `, ${item.detail}` : ''}: ${percent(item.speed)} szybkości wzorca${item.anchor ? '' : `, ${item.words}`}${link ? '. Otwórz kod' : ''}`}
          onClick={
            link
              ? ({ currentTarget }) =>
                  void open(
                    currentTarget,
                    link.ahead,
                    link.to,
                    { state: link.state },
                    reviewMorph,
                  )
              : undefined
          }
          onFocus={() => onActive(item.key)}
          onBlur={() => onActive()}
        />
        {active && (
          <div className="outcome-tip" role="tooltip">
            <strong>
              {item.kind === 'reference'
                ? referenceTitle(item.name)
                : item.name}
            </strong>
            {item.detail && <span>{item.detail}</span>}
            <span className="outcome-tip-main">
              {item.anchor
                ? '100%: do niego porównujemy resztę'
                : `${percent(item.speed)} · ${item.words}${toReference(item)}`}
            </span>
            <small>
              Czas {milliseconds(item.cpuMs)}
              {!item.anchor &&
                item.slowest !== item.fastest &&
                ` · najpewniej od ${percent(item.slowest)} do ${percent(item.fastest)}`}
            </small>
            {link && (
              <small className="outcome-tip-open">
                Kliknij, aby otworzyć kod
              </small>
            )}
          </div>
        )}
      </div>
      <span
        className="outcome-chart-name"
        data-short={
          !dense && item.short.startsWith('Uczestnik ')
            ? item.short.replace('Uczestnik', 'Ucz.')
            : undefined
        }
        aria-hidden="true"
      >
        {dense ? item.tiny : item.short}
      </span>
    </div>
  );
}

/**
 * Everyone's speed at a glance, a bar each: the places from the first on, every one a group with
 * its name under it, then the references. Taller is faster. The dashed line is the reference
 * solution, 100%. How far the measurements spread is said on hover, not drawn on the bars: lines
 * on bars are mostly misread (Correll and Gleicher), a shared place says the same.
 */
export function ResultsChart({
  view: { places, references },
  label,
}: {
  view: RankingView;
  label: string;
}) {
  const [active, setActive] = useState<string>();
  const people = places.flatMap((place) => place.people);
  const count = people.length + references.length;
  const dense = count >= crowded;
  const top = Math.min(
    tallest,
    Math.max(...people.concat(references).map(({ speed }) => speed), 100),
  );
  const height = (speed: number) => `${Math.min(speed / top, 1) * 100}%`;
  const order = new Map(
    [...people, ...references].map(({ key }, index) => [key, index]),
  );
  const bars = (items: Measured[]) =>
    items.map((item) => (
      <Bar
        key={item.key}
        item={item}
        height={height}
        index={order.get(item.key)!}
        dense={dense}
        active={active === item.key}
        onActive={setActive}
      />
    ));
  return (
    <figure
      className="outcome-chart"
      aria-label={label}
      data-dense={dense || undefined}
      data-many={count >= many || undefined}
      style={{ '--anchor': 100 / top } as CSSProperties}
      onMouseLeave={() => setActive(undefined)}
    >
      <div
        className="outcome-chart-axis"
        data-low={top > 200 || undefined}
        aria-hidden="true"
      >
        <span className="outcome-chart-faster">
          szybciej <Icon name="arrowUp" />
        </span>
        <span className="outcome-chart-hundred">100%</span>
      </div>
      <div
        className="outcome-chart-groups"
        data-active={active ? '' : undefined}
      >
        <span className="outcome-chart-line" aria-hidden="true" />
        {places.map(({ place, medal, people: shared }) => (
          <div
            key={place}
            className="outcome-chart-group"
            style={{ '--n': shared.length } as CSSProperties}
          >
            <div className="outcome-chart-bars">{bars(shared)}</div>
            <span
              className="outcome-chart-place"
              data-medal={medal}
              aria-hidden="true"
            >
              {medal && <Icon name="star" />}
              {place}.
              {!dense && <span className="outcome-chart-word"> miejsce</span>}
              {!dense && shared.length > 1 && ' ex aequo'}
            </span>
          </div>
        ))}
        {references.length > 0 && (
          <div
            className="outcome-chart-group"
            data-kind="reference"
            style={{ '--n': references.length } as CSSProperties}
          >
            <div className="outcome-chart-bars">{bars(references)}</div>
            <span className="outcome-chart-place" aria-hidden="true">
              {references.length > 1 ? 'wzorce' : 'wzorzec'}
            </span>
          </div>
        )}
      </div>
    </figure>
  );
}
