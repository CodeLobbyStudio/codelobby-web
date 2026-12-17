import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '../../../shared/components/Icon';
import { at, type away } from './motion';

/** The people of the films: each has one color, in every film and in the chart. */
const people = {
  ola: { name: 'Ola Mazur', initials: 'OM', number: '240112', tone: 3 },
  maja: { name: 'Maja Zięba', initials: 'MZ', number: '240119', tone: 6 },
  ewa: { name: 'Ewa Krawczyk', initials: 'EK', number: '240108', tone: 1 },
  kuba: { name: 'Kuba Lis', initials: 'KL', number: '240115', tone: 5 },
  tomek: { name: 'Tomek Wójcik', initials: 'TW', number: '240121', tone: 0 },
} as const;
export type PersonId = keyof typeof people;

/** What a phone has no room for. */
export function Wide({ children }: { children: ReactNode }) {
  return <span className="film-wide">{children}</span>;
}

export function Avatar({
  of,
  nameless = false,
}: {
  of: PersonId;
  /** Someone is there, but not said who (as others waiting in a lobby). */
  nameless?: boolean;
}) {
  return (
    <span className="film-avatar" data-tone={people[of].tone}>
      {nameless ? <Icon name="user" /> : people[of].initials}
    </span>
  );
}

export function PersonName({
  of,
  part,
}: {
  of: PersonId;
  part?: 'first' | 'number';
}) {
  if (part === 'number') return people[of].number;
  return part ? people[of].name.split(' ')[0] : people[of].name;
}

export function PersonChip({
  of,
  numbered = false,
}: {
  of: PersonId;
  numbered?: boolean;
}) {
  return (
    <span className="film-person">
      <Avatar of={of} /> {people[of].name}
      {numbered && <small>{people[of].number}</small>}
    </span>
  );
}

type Away = ReturnType<typeof away>;

/** Text written a character at a time while `writing`, with the caret going along. */
export function Typed({
  text,
  writing,
  gap,
}: {
  text: string;
  writing: boolean;
  gap: number;
}) {
  return (
    <span
      className="film-typed"
      data-on={writing || undefined}
      style={{ '--gap': `${gap}ms` } as CSSProperties}
    >
      {[...text].map((character, index) => (
        <span key={index} style={at(index * gap)}>
          {character}
        </span>
      ))}
    </span>
  );
}

const states = {
  waiting: 'Oczekiwanie na start',
  live: 'Sesja trwa',
  ended: 'Sesja zakończona',
};

/** The dark top of a lobby page: its name and how the lobby stands. */
export function LobbyHead({
  title,
  state,
  children,
  away,
}: {
  title: string;
  state?: keyof typeof states;
  children: ReactNode;
  away?: Away;
}) {
  return (
    <div className="film-head" data-away={away}>
      <strong>{title}</strong>
      <span className="film-facts">
        {state && (
          <span className="film-state" data-state={state}>
            {states[state]}
          </span>
        )}
        <span>{children}</span>
      </span>
    </div>
  );
}

/** A page on the white sheet of the lobby. */
export function Page({
  name,
  away,
  children,
}: {
  name: string;
  away?: Away;
  children: ReactNode;
}) {
  return (
    <div className={`film-page film-${name}`} data-away={away}>
      {children}
    </div>
  );
}

/** A number in a ring which draws itself up to its share (0–1); a full one is simply there. */
export function Ring({
  share,
  value,
  unit,
}: {
  share: number;
  value: ReactNode;
  unit: string;
}) {
  return (
    <span className="film-ring">
      <svg viewBox="0 0 84 84" width="84" height="84">
        <circle cx="42" cy="42" r="38" />
        <circle
          cx="42"
          cy="42"
          r="38"
          pathLength={100}
          strokeDasharray={share < 1 ? `${share * 100} 100` : undefined}
        />
      </svg>
      <b>{value}</b>
      <small>{unit}</small>
    </span>
  );
}

/** The dark editor of the workspace: its tab, what stands beside it, and the numbered lines. */
export function EditorPanel({
  icon = 'code',
  beside,
  lines,
  under,
}: {
  icon?: 'code' | 'lock';
  beside: ReactNode;
  lines: readonly ReactNode[];
  under?: ReactNode;
}) {
  return (
    <div className="film-panel film-editor">
      <span className="film-panel-bar">
        <span className="film-tab">
          <Icon name={icon} /> Solution.java
        </span>
        {beside}
      </span>
      <div className="film-dark">
        <code className="home-code">
          {lines.map((line, index) => (
            <span key={index} className="film-line">
              {line}
            </span>
          ))}
        </code>
        {under}
      </div>
    </div>
  );
}
