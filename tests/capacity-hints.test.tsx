import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import type { Capacity } from '../src/features/lobby/capacity';
import CreateLobbyPage from '../src/features/lobby/CreateLobbyPage';
import { LobbyPage } from '../src/features/lobby/LobbyPage';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

const capacity: Capacity = {
  workers: 6,
  secondsPerGrade: 9.5,
  measured: true,
  gradesPerMinute: 37.9,
  queuedGrades: 12,
  queueMinutes: 0.3,
};

const tasks = ['Sortowanie', 'Kolejka', 'Graf'].map((title, index) => ({
  taskId: 8 + index,
  title,
  position: index,
}));

function lobby(status: string, role: 'HOST' | 'PARTICIPANT', extra = {}) {
  return {
    id: 17,
    name: 'Laboratorium',
    joinCode: 'ABCD1234',
    status,
    role,
    maxParticipants: 20,
    durationMinutes: 30,
    endsAt: null,
    allowedLanguages: ['JAVA'],
    members: [
      { userId: 1, role: 'HOST' },
      { userId: 2, role: 'PARTICIPANT' },
    ],
    tasks,
    ...extra,
  };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

/** Answers by path; anything else is a failed request. */
function stubFetch(routes: Record<string, () => Response>) {
  const fetch = vi.fn(async (path: string) => {
    const answer = routes[path];
    if (answer) return answer();
    if (path.endsWith('/events')) return json({ code: 'NOT_FOUND' }, 404);
    throw new Error('Unexpected request ' + path);
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function asked(fetch: ReturnType<typeof stubFetch>, path: string) {
  return fetch.mock.calls.some(([called]) => called === path);
}

/** Lets an answered request reach the page. */
async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

function renderLobby() {
  render(
    <MemoryRouter initialEntries={['/lobbies/17']}>
      <Routes>
        <Route path="/lobbies/:lobbyId" element={<LobbyPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderCreate() {
  render(
    <MemoryRouter initialEntries={['/lobbies/new']}>
      <CreateLobbyPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The estimate line: its numbers sit in spans of their own, so match the whole paragraph. */
function wholeLine(text: string | RegExp) {
  return (_content: string, element: Element | null) =>
    element?.tagName === 'P' &&
    (typeof text === 'string'
      ? element.textContent === text
      : text.test(element.textContent ?? ''));
}

describe('„Utwórz lobby”', () => {
  it('estimates the grading from the seats and the chosen tasks', async () => {
    stubFetch({
      '/api/capacity': () => json(capacity),
      '/api/tasks/mine?page=0&size=20': () =>
        json({
          content: tasks.map(({ taskId, title }) => ({
            id: taskId,
            title,
            languages: ['JAVA'],
          })),
          page: { totalPages: 1 },
        }),
    });
    renderCreate();
    const user = userEvent.setup();

    // Two seats: the host and one participant, with the new task. The line is short; the
    // details come on hover.
    await user.click(screen.getByRole('radio', { name: '2 osoby' }));
    const estimate = await screen.findByText(
      wholeLine(
        'Wyniki będą gotowe ok. 3–5 min po uruchomieniu testów: najpierw testy ok. 1 min, potem ranking szybkości.',
      ),
    );
    expect(estimate).toBeVisible();
    expect(estimate).toHaveAttribute(
      'title',
      expect.stringContaining(
        'Gdy 1 uczestnik odda 1 zadanie, serwer sprawdzi testami 1 rozwiązanie.',
      ),
    );

    await user.click(screen.getByRole('radio', { name: '20 osób' }));
    // The numbers count to their new values.
    expect(
      await screen.findByText(
        wholeLine(
          'Wyniki będą gotowe ok. 12–21 min po uruchomieniu testów: najpierw testy ok. 1 min, potem ranking szybkości.',
        ),
      ),
    ).toBeVisible();

    // The task is chosen in the wizard's second step.
    await user.click(screen.getByRole('button', { name: /^Krok 2: Zadanie/ }));
    await user.click(
      screen.getByRole('radio', { name: 'Wybierz z moich zadań' }),
    );
    // Two tasks: twice the solutions to grade and two rankings to measure.
    const [first, second] = tasks;
    const pick = async (title: string) =>
      screen.findByRole('checkbox', { name: new RegExp(`^${title}`) });
    await user.click(await pick(first.title));
    await user.click(await pick(second.title));
    expect(await pick(first.title)).toBeChecked();
    expect(await pick(second.title)).toBeChecked();
    await user.click(screen.getByRole('button', { name: /^Krok 1: Sesja/ }));
    expect(
      await screen.findByText(
        wholeLine(
          'Wyniki będą gotowe ok. 24–41 min po uruchomieniu testów: najpierw testy ok. 2 min, potem ranking szybkości.',
        ),
      ),
    ).toBeVisible();
  }, 15_000);

  it('promises no ranking for a new task without references', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) =>
        path === '/api/capacity' ? json(capacity) : json({}, 404),
      ),
    );
    const { SessionEstimateHint } =
      await import('../src/features/lobby/CapacityHints');
    render(
      <SessionEstimateHint short participants={19} tasks={1} ranking={false} />,
    );
    expect(
      await screen.findByText(
        wholeLine('Wyniki będą gotowe ok. 1 min po uruchomieniu testów.'),
      ),
    ).toBeVisible();
  });

  it('marks an estimate the server has not measured yet', async () => {
    stubFetch({
      '/api/capacity': () => json({ ...capacity, measured: false }),
    });
    renderCreate();
    expect(
      await screen.findByText(
        wholeLine(/potem ranking szybkości\. To wstępny szacunek\.$/),
      ),
    ).toBeVisible();
  });
});

describe('the host’s lobby', () => {
  it('estimates the grading of a full lobby beside „Rozpocznij sesję”', async () => {
    stubFetch({
      '/api/lobbies/17': () => json(lobby('WAITING', 'HOST')),
      '/api/capacity': () => json(capacity),
    });
    renderLobby();
    const start = await screen.findByRole('button', {
      name: 'Rozpocznij sesję',
    });
    // 19 participants hand in all 3 tasks after the 12 grades already queued.
    expect(
      await within(start.closest('.lobby-stage-start')!).findByText(
        'Ocena po sesji: ok. 2 min (57 rozwiązań).',
      ),
    ).toBeVisible();
  });

  it('shows the grades waiting on the server during the session', async () => {
    stubFetch({
      '/api/lobbies/17': () => json(lobby('ACTIVE', 'HOST')),
      '/api/capacity': () => json(capacity),
    });
    renderLobby();
    const tasksCard = await screen.findByRole('region', { name: 'Zadania' });
    expect(
      await within(tasksCard).findByText(
        'Na serwerze czeka 12 ocen · poniżej minuty',
      ),
    ).toBeVisible();
  });

  it('says nothing while the queue is empty', async () => {
    const fetch = stubFetch({
      '/api/lobbies/17': () => json(lobby('ACTIVE', 'HOST')),
      '/api/capacity': () =>
        json({ ...capacity, queuedGrades: 0, queueMinutes: 0 }),
    });
    renderLobby();
    await screen.findByRole('region', { name: 'Zadania' });
    await waitFor(() => expect(asked(fetch, '/api/capacity')).toBe(true));
    await settle();
    expect(screen.queryByText(/Na serwerze/)).not.toBeInTheDocument();
  });

  it('shows the queue while the finished session’s grades are pending', async () => {
    stubFetch({
      '/api/lobbies/17': () =>
        json(lobby('FINISHED', 'HOST', { evaluationRequested: true })),
      '/api/lobbies/17/submissions': () =>
        json([
          {
            id: 21,
            userId: 2,
            taskId: 8,
            title: 'Sortowanie',
            submittedAt: '2026-12-14T15:00:00Z',
          },
        ]),
      '/api/lobbies/17/grades': () =>
        json([{ submissionId: 21, grade: { state: 'QUEUED' } }]),
      '/api/capacity': () =>
        json({ ...capacity, queuedGrades: 3, queueMinutes: 0.1 }),
    });
    renderLobby();
    const results = await screen.findByRole('region', {
      name: 'Wyniki sesji',
    });
    expect(
      await within(results).findByText(
        'Na serwerze czekają 3 oceny · poniżej minuty',
      ),
    ).toBeVisible();
  });

  it('does not ask a participant’s page about the server', async () => {
    const fetch = stubFetch({
      '/api/lobbies/17': () => json(lobby('ACTIVE', 'PARTICIPANT')),
      '/api/capacity': () => json(capacity),
    });
    renderLobby();
    await screen.findByRole('region', { name: 'Zadania' });
    await settle();
    expect(asked(fetch, '/api/capacity')).toBe(false);
    expect(screen.queryByText(/Na serwerze|Ocena po sesji/)).toBeNull();
  });
});

describe('without the capacity', () => {
  it.each([
    ['an unreachable Runner', () => json({ code: 'RUNNER_UNAVAILABLE' }, 503)],
    [
      'a network error',
      () => {
        throw new TypeError('Failed to fetch');
      },
    ],
  ])('hides every hint after %s', async (_name, answer) => {
    const fetch = stubFetch({
      '/api/lobbies/17': () => json(lobby('WAITING', 'HOST')),
      '/api/capacity': answer,
    });
    renderCreate();
    await waitFor(() => expect(asked(fetch, '/api/capacity')).toBe(true));
    await settle();
    expect(screen.queryByText(/Ocena po sesji/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();

    fetch.mockClear();
    renderLobby();
    await screen.findByRole('button', { name: 'Rozpocznij sesję' });
    await waitFor(() => expect(asked(fetch, '/api/capacity')).toBe(true));
    await settle();
    expect(screen.queryByText(/Ocena po sesji/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
