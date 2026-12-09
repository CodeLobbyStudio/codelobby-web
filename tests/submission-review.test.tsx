import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import SubmissionReviewPage from '../src/features/lobby/SubmissionReviewPage';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
  }: {
    file?: { path: string; role: string; content: string };
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        value={file.content}
        readOnly={file.role === 'READ_ONLY'}
        onChange={() => {}}
      />
    ),
}));

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

const lobby = {
  id: 17,
  name: 'Laboratorium',
  joinCode: 'ABCD1234',
  status: 'FINISHED',
  role: 'HOST',
  maxParticipants: 5,
  durationMinutes: 30,
  endsAt: null,
  allowedLanguages: ['JAVA'],
  speedRankingAvailable: true,
  evaluationRequested: true,
  resultsPublished: false,
  members: [
    { userId: 1, role: 'HOST', displayName: 'Hanna Prowadząca' },
    { userId: 2, role: 'PARTICIPANT', displayName: 'Anna Nowak' },
    { userId: 3, role: 'PARTICIPANT', displayName: 'Bartek Kowalski' },
  ],
  tasks: [{ taskId: 8, title: 'Wyszukiwanie binarne', position: 0 }],
  participantProgress: [2, 3].map((userId) => ({
    userId,
    emailId: `p${userId}`,
    studentNumber: `10000${userId}`,
    tasks: { 8: 'SUBMITTED' },
  })),
};

const finished = (passed: number) => ({
  state: 'FINISHED',
  result: {
    status: passed === 2 ? 'ACCEPTED' : 'WRONG_ANSWER',
    publicTests: { passed: 1, total: 1 },
    hiddenTests: { passed, total: 2 },
  },
});

function serve(path: string) {
  if (path === '/api/lobbies/17') return json(lobby);
  if (path === '/api/lobbies/17/submissions')
    return json(
      [2, 3].map((userId) => ({
        id: 20 + userId,
        userId,
        taskId: 8,
        title: 'Wyszukiwanie binarne',
        submittedAt: '2026-12-14T15:00:00Z',
      })),
    );
  if (path === '/api/lobbies/17/grades')
    return json([
      { submissionId: 22, grade: finished(1) },
      { submissionId: 23, grade: finished(2) },
    ]);
  // The host's grade of one solution, test by test: a hidden test only with its result.
  if (path === '/api/lobbies/17/submissions/22/grading') {
    const grade = finished(1);
    return json({
      ...grade,
      result: {
        ...grade.result,
        publicTests: { passed: 0, total: 1 },
        tests: [
          {
            testId: 'public-1',
            hidden: false,
            status: 'WRONG_ANSWER',
            input: [1, 3, 5],
            expectedOutput: 1,
            actualOutput: -1,
          },
          { testId: 'hidden-1', hidden: true, status: 'ACCEPTED' },
          { testId: 'hidden-2', hidden: true, status: 'TIME_LIMIT_EXCEEDED' },
        ],
      },
    });
  }
  // Graded before tests were kept one by one: the totals only.
  if (path === '/api/lobbies/17/submissions/23/grading')
    return json(finished(2));
  if (path === '/api/lobbies/17/speed-rankings')
    return json([
      {
        taskId: 8,
        taskVersionId: 'version-8',
        title: 'Wyszukiwanie binarne',
        status: 'READY',
        editableFiles: ['src/Solution.java'],
        rounds: 5,
        discardedRounds: 1,
        minimumRatio: 1.1,
        entries: [
          {
            userId: 3,
            mine: false,
            bestRank: 1,
            worstRank: 1,
            cpuMs: 12,
            relativeTime: 1.25,
            lower: 1.2,
            upper: 1.3,
            relation: 'SLOWER',
          },
        ],
        reason: null,
        references: [],
      },
    ]);
  const reviewed = /^\/api\/lobbies\/17\/submissions\/(22|23)\/review$/.exec(
    path,
  );
  if (reviewed)
    return json({
      files: [
        {
          path: 'src/Solution.java',
          content:
            reviewed[1] === '22'
              ? 'class Solution {}'
              : 'class Solution { int fast; }',
        },
      ],
      hasPublicTests: true,
      publicEvaluation: null,
      title: 'Wyszukiwanie binarne',
      description: 'Znajdź indeks liczby w posortowanej tablicy.',
      taskFiles: [
        {
          path: 'src/Helpers.java',
          type: 'READ_ONLY',
          content: 'class Helpers {}',
        },
        { path: 'src/Solution.java', type: 'EDITABLE', content: 'starter' },
      ],
      publicTestIds: ['public-1'],
    });
  return json({ code: 'NOT_FOUND' }, 404);
}

function Results() {
  const { state } = useLocation();
  return <p>Wyniki, ostatnio oglądane: {String(state?.reviewedSubmission)}</p>;
}

beforeEach(() => {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => serve(path)),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('opens a submitted solution in the editor, read-only, with its verdict and the task', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={['/lobbies/17/submissions/22']}>
      <Routes>
        <Route
          path="/lobbies/:lobbyId/submissions/:submissionId"
          element={<SubmissionReviewPage />}
        />
        <Route path="/lobbies/:lobbyId" element={<Results />} />
      </Routes>
    </MemoryRouter>,
  );

  // The header says whose solution it is, with the index number and the verdict.
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Anna Nowak' }),
  ).toBeVisible();
  const header = within(screen.getByRole('banner'));
  expect(header.getByText('AN')).toBeVisible();
  expect(document.querySelector('.workspace-person-detail')).toHaveTextContent(
    'Nr indeksu 100002',
  );
  expect(header.getByText('Błędna odpowiedź')).toBeVisible();

  // The description as in the participant's preview: the title, then the text.
  const brief = within(screen.getByRole('region', { name: 'Treść zadania' }));
  expect(brief.getByText('Wyszukiwanie binarne')).toBeVisible();
  expect(
    brief.getByText('Znajdź indeks liczby w posortowanej tablicy.'),
  ).toBeVisible();

  // The files as in the task creator's "Pliki projektu": each with its role in a tag, the
  // participant's own as their solution, and over the code the file's role.
  expect(screen.getByText('rozwiązanie')).toBeVisible();
  expect(document.querySelector('.workspace-path-role')?.textContent).toBe(
    'Tylko do odczytu',
  );

  // Over the code too: when it was handed in.
  const submitted = document.querySelector('.workspace-submitted')!;
  expect(submitted).toHaveTextContent(
    /^Oddano \d{1,2}\.\d{2}\.\d{4}, \d{2}:\d{2}$/,
  );
  // What stands there already is not said again in the browser's tooltips.
  expect(document.querySelector('.workspace-ide [title]')).toBeNull();

  // The task's text cannot be copied out, by the host either.
  expect(
    fireEvent.copy(document.querySelector('.workspace-brief-title')!),
  ).toBe(false);

  // The submitted code in place of the starter; nothing can be changed or submitted.
  const code = screen.getByRole('textbox', { name: 'src/Solution.java' });
  expect(code).toHaveValue('class Solution {}');
  expect(code).toHaveAttribute('readonly');
  expect(
    screen.queryByRole('button', { name: /Oddaj rozwiązanie/ }),
  ).not.toBeInTheDocument();
  await user.click(
    screen.getByRole('button', {
      name: 'src/Helpers.java (tylko do odczytu)',
    }),
  );
  expect(screen.getByRole('textbox', { name: 'src/Helpers.java' })).toHaveValue(
    'class Helpers {}',
  );

  // Nothing runs here: no Run. The grade from the submission waits in a small button under
  // the project, and opens from it into the panel.
  expect(screen.queryByRole('button', { name: 'Run' })).not.toBeInTheDocument();
  expect(screen.getByText(/^Oczekiwano/)).not.toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Pokaż panel Ocena' }));
  expect(
    screen.queryByRole('button', { name: 'Pokaż panel Ocena' }),
  ).not.toBeInTheDocument();
  const panel = within(screen.getByRole('region', { name: 'Ocena' }));
  expect(
    panel.queryByRole('button', { name: 'Uruchom ponownie' }),
  ).not.toBeInTheDocument();
  expect(
    panel.queryByRole('button', { name: 'Zamknij panel Run' }),
  ).not.toBeInTheDocument();
  // No tools of a console: there is nothing to run, clear or walk through.
  expect(panel.getAllByRole('button')).toHaveLength(1);
  expect(panel.queryByRole('toolbar')).not.toBeInTheDocument();
  // The score once, in the header.
  expect(panel.getByRole('status')).toHaveTextContent(
    /^Zaliczone 1 z 3 testów$/,
  );
  // Test by test: the failed public one with what went wrong, the hidden ones by result.
  const visible = within(
    panel.getByRole('region', { name: 'Testy publiczne' }),
  );
  expect(visible.getByRole('heading')).toHaveTextContent(
    'Testy publiczne 0 z 1',
  );
  expect(visible.getByText('public-1')).toBeVisible();
  expect(visible.getByText('niezaliczony')).toBeInTheDocument();
  expect(
    [...document.querySelectorAll('.grade-data dt, .grade-data dd')].map(
      ({ textContent }) => textContent?.trim(),
    ),
  ).toEqual(['Wejście', '[1, 3, 5]', 'Oczekiwano', '1', 'Otrzymano', '-1']);
  expect(document.querySelector('.grade-data mark')).toHaveTextContent('-1');
  const hidden = within(panel.getByRole('region', { name: 'Testy ukryte' }));
  expect(hidden.getByRole('heading')).toHaveTextContent('Testy ukryte 1 z 2');
  expect(hidden.getByText('hidden-1')).toBeVisible();
  // Only a verdict other than the whole solution's is said beside a test.
  expect(hidden.getByText('przekroczony limit czasu')).toBeVisible();
  expect(hidden.queryByText(/^Oczekiwano/)).not.toBeInTheDocument();
  // A failed solution is not measured, so nothing is said of its speed.
  expect(
    panel.queryByRole('region', { name: 'Szybkość' }),
  ).not.toBeInTheDocument();

  // Hidden again to the same button, with nothing in between.
  await user.click(panel.getByRole('button', { name: 'Ukryj panel Ocena' }));
  expect(screen.getByText('public-1')).not.toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Pokaż panel Ocena' }),
  ).toBeVisible();

  // The other solutions of the task, in the list's order.
  expect(document.querySelector('.workspace-pager-count')).toHaveTextContent(
    '1 z 2',
  );
  expect(screen.getByRole('link', { name: /^Następne/ })).toHaveAttribute(
    'href',
    '/lobbies/17/submissions/23',
  );
  expect(screen.getByLabelText('Poprzednie')).toHaveAttribute(
    'aria-disabled',
    'true',
  );

  await user.click(screen.getByRole('link', { name: /Wróć do wyników/ }));
  expect(screen.getByText('Wyniki, ostatnio oglądane: 22')).toBeVisible();
});

it('follows the measuring of the speed until it is known', async () => {
  let measured = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      const answer = serve(path);
      if (path !== '/api/lobbies/17/speed-rankings' || measured) return answer;
      const [ranking] = await answer.json();
      return json([{ ...ranking, status: 'RUNNING', entries: [] }]);
    }),
  );
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    render(
      <MemoryRouter initialEntries={['/lobbies/17/submissions/23']}>
        <Routes>
          <Route
            path="/lobbies/:lobbyId/submissions/:submissionId"
            element={<SubmissionReviewPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Trwa pomiar.')).toBeInTheDocument();
    measured = true;
    await act(() => vi.advanceTimersByTimeAsync(4500));
    await waitFor(() =>
      expect(screen.queryByText('Trwa pomiar.')).not.toBeInTheDocument(),
    );
    const asked = vi.mocked(fetch).mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(9000));
    expect(vi.mocked(fetch).mock.calls).toHaveLength(asked);
  } finally {
    vi.useRealTimers();
  }
});

it('steps through the solutions in the order of the results list it came from', async () => {
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: '/lobbies/17/submissions/22',
          state: { reviewOrder: [23, 22] },
        },
      ]}
    >
      <Routes>
        <Route
          path="/lobbies/:lobbyId/submissions/:submissionId"
          element={<SubmissionReviewPage />}
        />
      </Routes>
    </MemoryRouter>,
  );

  await waitFor(() =>
    expect(document.querySelector('.workspace-pager-count')).toHaveTextContent(
      '2 z 2',
    ),
  );
  expect(screen.getByRole('link', { name: /^Poprzednie/ })).toHaveAttribute(
    'href',
    '/lobbies/17/submissions/23',
  );
  expect(screen.getByLabelText('Następne')).toHaveAttribute(
    'aria-disabled',
    'true',
  );

  // Stepping keeps the page: only the solution changes, not the description.
  const brief = screen.getByRole('region', { name: 'Treść zadania' });
  const eased: string[] = [];
  const dissolved: string[] = [];
  const animate = vi.fn(function (this: HTMLElement) {
    (this.closest('.workspace-ide') ? eased : dissolved).push(
      this.textContent ?? '',
    );
    return { cancel() {} } as Animation;
  });
  Object.defineProperty(HTMLElement.prototype, 'animate', {
    configurable: true,
    value: animate,
  });
  expect(
    screen.getByRole('heading', { level: 1, name: 'Anna Nowak' }),
  ).toBeVisible();
  const clock = vi.spyOn(performance, 'now').mockReturnValue(5000);
  await userEvent.click(screen.getByRole('link', { name: /^Poprzednie/ }));
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Bartek Kowalski' }),
  ).toBeVisible();
  expect(
    screen.getByRole('textbox', { name: 'src/Solution.java' }),
  ).toHaveValue('class Solution { int fast; }');
  expect(screen.getByRole('region', { name: 'Treść zadania' })).toBe(brief);
  expect(screen.queryByText('Ładowanie rozwiązania…')).not.toBeInTheDocument();
  expect(document.querySelector('.workspace-pager-count')).toHaveTextContent(
    '1 z 2',
  );
  // Only what differs swaps: the old words leave where they were, the new ones come in.
  // „Nr indeksu” and „z 2” are the same for both, so they stand still.
  expect(eased.sort()).toEqual([
    '1',
    '100003',
    'BK',
    'Bartek Kowalski',
    'Zaliczone',
  ]);
  expect(dissolved.sort()).toEqual([
    '100002',
    '2',
    'AN',
    'Anna Nowak',
    'Błędna odpowiedź',
  ]);

  // At the end of the list the arrow only goes off: it is the same element, still in focus.
  const off = screen.getByLabelText('Poprzednie');
  expect(off).toHaveFocus();
  expect(off).toHaveAttribute('aria-disabled', 'true');
  expect(off).not.toHaveAttribute('href');

  // Stepping on at once, the host is looking for someone: nothing moves, no old words stay.
  eased.length = dissolved.length = 0;
  await userEvent.click(screen.getByRole('link', { name: /^Następne/ }));
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Anna Nowak' }),
  ).toBeVisible();
  expect(eased).toEqual([]);
  expect(dissolved).toEqual([]);
  expect(screen.queryByText('Bartek Kowalski')).not.toBeInTheDocument();
  clock.mockRestore();
  await userEvent.click(screen.getByRole('link', { name: /^Poprzednie/ }));
  await screen.findByRole('heading', { level: 1, name: 'Bartek Kowalski' });
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;

  // Its grade from before tests were kept one by one, and its place in the ranking.
  await userEvent.click(
    screen.getByRole('button', { name: 'Pokaż panel Ocena' }),
  );
  const panel = within(screen.getByRole('region', { name: 'Ocena' }));
  expect(panel.getByRole('region', { name: 'Testy ukryte' })).toHaveTextContent(
    'Testy ukryte 2 z 2Wszystkie zaliczone',
  );
  expect(
    panel.getByText(
      'Ta ocena jest starsza i nie ma listy pojedynczych testów.',
    ),
  ).toBeVisible();
  expect(panel.getByRole('region', { name: 'Szybkość' })).toHaveTextContent(
    'Szybkość1. miejsce z 1 80% szybkości wzorca, 20% wolniej',
  );
});
