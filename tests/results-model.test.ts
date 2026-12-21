import { describe, expect, it } from 'vitest';
import type { SpeedRanking } from '../src/features/lobby/lobbyApi';
import { initials } from '../src/shared/avatar';
import {
  percent,
  rankingMessage,
  rankingView,
  speedOf,
  speedWords,
} from '../src/features/lobby/resultsModel';

const entry = (userId: number, relativeTime: number, bestRank: number) => ({
  userId,
  mine: false,
  bestRank,
  worstRank: 9,
  cpuMs: 100 * relativeTime,
  relativeTime,
  lower: relativeTime * 0.9,
  upper: relativeTime * 1.1,
});

function view(entries: ReturnType<typeof entry>[], names: string[] = []) {
  return rankingView(
    {
      entries,
      references: [],
      slots: [{ key: 'MEDIUM', label: 'Średni', anchor: true }],
    } as unknown as SpeedRanking,
    new Map(names.map((name, index) => [index + 1, { name }])),
    true,
    () => undefined,
  );
}

it('takes whole characters for the letters of a name, also an emoji', () => {
  expect(initials('Ania 🦊')).toBe('A🦊');
  expect(initials('🦊')).toBe('🦊');
  const { places } = view(
    [entry(1, 0.9, 1), entry(2, 1.1, 2)],
    ['Ania 🦊', 'Ania Nowak'],
  );
  expect(
    places.flatMap(({ people }) => people.map(({ short }) => short)),
  ).toEqual(['Ania 🦊.', 'Ania N.']);
});

describe('the speed of a solution', () => {
  it('is a share of the reference, more is faster, and the words are the same number', () => {
    const said = (time: number) =>
      `${percent(speedOf(time))} ${speedWords(time)}`;
    expect([0.8, 1, 1.3157, 1.6004, 2.4, 0.5, 0.08].map(said)).toEqual([
      '125% 25% szybciej',
      '100% tak samo szybko',
      '76% 24% wolniej',
      '62% 38% wolniej',
      '42% 2,4× wolniej',
      '200% 2× szybciej',
      '1250% 12,5× szybciej',
    ]);
    expect(percent(speedOf(400))).toBe('<1%');
  });

  it('does not tell a difference the measurement cannot confirm', () => {
    expect(speedWords(1.04, 'UNDECIDED')).toBe('podobnie szybko');
    expect(speedWords(0.97, 'EQUIVALENT')).toBe('tak samo szybko');
    expect(speedWords(0.8, 'FASTER')).toBe('25% szybciej');
  });
});

describe('the ranking by place', () => {
  it('puts who shares a place together, also when someone slower ranks higher', () => {
    const { places } = view([
      entry(1, 1.2, 2),
      entry(2, 1.3, 1),
      entry(3, 0.8, 1),
    ]);
    expect(
      places.map(({ place, people }) => [
        place,
        people.map(({ speed }) => speed),
      ]),
    ).toEqual([
      [1, [125, 77]],
      [2, [83]],
    ]);
  });

  it('gives two people of one name their surname’s initial', () => {
    const { places } = view(
      [entry(1, 0.8, 1), entry(2, 0.9, 1), entry(3, 1, 1)],
      ['Ania Nowak', 'Ania Kowalczyk', 'Ewa Kamińska'],
    );
    expect(places[0]!.people.map(({ short }) => short)).toEqual([
      'Ania N.',
      'Ania K.',
      'Ewa',
    ]);
  });

  it('says its main message in one sentence', () => {
    const names = [
      'Ania Nowak',
      'Ewa Kamińska',
      'Jan Lis',
      'Ola Bąk',
      'Ida Mak',
    ];
    const shared = (count: number) =>
      rankingMessage(
        view(
          names.slice(0, count).map((_, index) => entry(index + 1, 0.8, 1)),
          names,
        ),
      );
    expect(shared(0)).toBeUndefined();
    expect(shared(1)).toBe(
      'Najszybsze rozwiązanie: Ania Nowak, 25% szybciej niż wzorzec.',
    );
    expect(shared(2)).toBe(
      'Pierwsze miejsce dzielą 2 osoby: żadna nie była wyraźnie szybsza od drugiej.',
    );
    expect(shared(5)).toBe(
      'Pierwsze miejsce dzieli 5 osób: żadna nie była wyraźnie szybsza od pozostałych.',
    );
  });
});
