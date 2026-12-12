import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { GradeReport } from '../src/features/lobby/GradeReport';
import { speedPlace } from '../src/features/lobby/gradeText';
import type { GradeTest, SpeedRanking } from '../src/features/lobby/lobbyApi';

function graded(verdict: string, tests: GradeTest[]) {
  const counts = (hidden: boolean) => {
    const group = tests.filter((test) => test.hidden === hidden);
    return {
      passed: group.filter(({ status }) => status === 'ACCEPTED').length,
      total: group.length,
    };
  };
  return {
    state: 'FINISHED' as const,
    verdict,
    publicTests: counts(false),
    hiddenTests: counts(true),
    tests,
  };
}

const hidden = (status: string, count: number): GradeTest[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `hidden-${index + 1}`,
    hidden: true,
    status,
  }));

const values = () =>
  [...document.querySelectorAll('.grade-data dd')].map((value) =>
    value.textContent?.trim(),
  );

it('calls the arguments by name and marks only the items that differ', () => {
  render(
    <GradeReport
      names={['capacity', 'ops', 'keys']}
      grade={graded('WRONG_ANSWER', [
        {
          id: 'public-1',
          hidden: false,
          status: 'WRONG_ANSWER',
          input: [2, [1, 1, 0], [10, 2, 3]],
          expectedOutput: [15, -1, 30],
          actualOutput: [5, -1, 31],
        },
      ])}
    />,
  );
  const lines = [...document.querySelectorAll('.grade-argument')];
  // Lists that go together are written one item under another.
  expect(lines.map(({ textContent }) => textContent)).toEqual([
    'capacity = 2',
    'ops = [ 1, 1, 0]',
    'keys = [10, 2, 3]',
  ]);
  expect(values().slice(1)).toEqual(['[15, -1, 30]', '[ 5, -1, 31]']);
  expect(
    [...document.querySelectorAll('mark')].map(
      ({ textContent }) => textContent,
    ),
  ).toEqual(['5', '31']);
});

it('marks the whole value when it cannot be compared item by item', () => {
  render(
    <GradeReport
      names={['text']}
      grade={graded('WRONG_ANSWER', [
        {
          id: 'public-1',
          hidden: false,
          status: 'WRONG_ANSWER',
          input: ['a, b = "c"'],
          expectedOutput: [1, 2, 3],
          actualOutput: [1, 2],
        },
        {
          id: 'public-2',
          hidden: false,
          status: 'WRONG_ANSWER',
          input: ['x'],
          expectedOutput: true,
        },
        { id: 'public-3', hidden: false, status: 'WRONG_ANSWER' },
      ])}
    />,
  );
  expect(values()).toEqual([
    'text = "a, b = \\"c\\""',
    '[1, 2, 3]',
    '[1, 2]',
    'text = "x"',
    'true',
    'null albo wartość zbyt długa, żeby ją tu pokazać',
  ]);
  expect(document.querySelectorAll('mark')).toHaveLength(1);
  expect(
    screen.getByText('Dane tego testu są zbyt długie, żeby je tu pokazać.'),
  ).toBeVisible();
});

it('says once why tests have no results', () => {
  const { rerender } = render(
    <GradeReport
      grade={graded('COMPILATION_ERROR', [
        { id: 'public-1', hidden: false, status: 'NOT_RUN' },
        ...hidden('NOT_RUN', 6),
      ])}
    />,
  );
  expect(
    screen.getByText('Kod się nie kompiluje, dlatego testy nie mają wyników.'),
  ).toBeVisible();
  expect(screen.getAllByRole('listitem')).toHaveLength(7);
  expect(document.querySelector('.grade-data')).toBeNull();

  const after = (count: number) =>
    graded('TIME_LIMIT_EXCEEDED', [
      { id: 'public-1', hidden: false, status: 'ACCEPTED' },
      ...hidden('NOT_RUN', count),
    ]);
  for (const [count, words] of [
    [1, '1 test nie ma wyniku.'],
    [3, '3 testy nie mają wyniku.'],
    [6, '6 testów nie ma wyniku.'],
  ] as const) {
    rerender(<GradeReport grade={after(count)} />);
    expect(
      screen.getByText(
        `Rozwiązanie przekracza limit czasu (4 s na wszystkie testy razem), dlatego ${words}`,
      ),
    ).toBeVisible();
  }

  // A task whose references are slow gives more time, and says how much it gave.
  rerender(<GradeReport grade={{ ...after(3), cpuLimitMs: 8000 }} />);
  expect(
    screen.getByText(/limit czasu \(8 s na wszystkie testy razem\)/),
  ).toBeVisible();

  // The same verdict everywhere is not repeated beside each test.
  rerender(
    <GradeReport grade={graded('RUNTIME_ERROR', hidden('RUNTIME_ERROR', 3))} />,
  );
  expect(
    screen.getByText('Rozwiązanie kończy się błędem wykonania.'),
  ).toBeVisible();
  const list = within(screen.getByRole('list'));
  expect(list.queryByText('błąd wykonania')).not.toBeInTheDocument();
  expect(list.getAllByText('niezaliczony')).toHaveLength(3);
});

it('speaks of the speed only for an accepted solution', () => {
  const ranking = {
    status: 'READY',
    entries: [
      { userId: 1, bestRank: 1, worstRank: 2, relativeTime: 0.8016 },
      { userId: 4, bestRank: 1, worstRank: 2, relativeTime: 0.9 },
      {
        userId: 2,
        bestRank: 2,
        worstRank: 2,
        relativeTime: 1.234,
        relation: 'SLOWER',
      },
    ],
  } as unknown as SpeedRanking;
  const accepted = graded('ACCEPTED', hidden('ACCEPTED', 1));
  expect(speedPlace(ranking, 1, accepted)).toEqual({
    place: '1. miejsce z 3, ex aequo',
    detail: '125% szybkości wzorca, 25% szybciej',
  });
  expect(speedPlace(ranking, 2, accepted)).toEqual({
    place: '2. miejsce z 3',
    detail: '81% szybkości wzorca, 19% wolniej',
  });
  expect(speedPlace(ranking, 3, accepted)).toEqual({
    detail:
      'Bez miejsca w rankingu: to rozwiązanie nie za każdym razem dawało ten sam wynik, więc nie dało się zmierzyć jego czasu.',
  });
  expect(speedPlace({ ...ranking, status: 'RUNNING' }, 1, accepted)).toEqual({
    detail: 'Trwa pomiar.',
  });
  const failed = graded('WRONG_ANSWER', hidden('WRONG_ANSWER', 1));
  expect(speedPlace(ranking, 1, failed)).toBeUndefined();
  expect(speedPlace(ranking, 1, null)).toBeUndefined();
  expect(speedPlace(undefined, 1, accepted)).toBeUndefined();
});
