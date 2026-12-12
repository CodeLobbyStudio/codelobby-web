import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import { LobbyPage } from '../src/features/lobby/LobbyPage';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

const people = [
  { userId: 2, displayName: 'Anna Nowak', number: '100001' },
  { userId: 3, displayName: 'Bartek Kowalski', number: '100002' },
  { userId: 4, displayName: 'Dawid Wójcik', number: '100004' },
];

function finishedLobby(
  role: 'HOST' | 'PARTICIPANT',
  flags: { evaluationRequested?: boolean; resultsPublished?: boolean },
) {
  return {
    id: 17,
    name: 'Laboratorium',
    joinCode: 'ABCD1234',
    status: 'FINISHED',
    role,
    maxParticipants: 5,
    durationMinutes: 30,
    endsAt: null,
    allowedLanguages: ['JAVA'],
    speedRankingAvailable: true,
    evaluationRequested: flags.evaluationRequested ?? false,
    resultsPublished: flags.resultsPublished ?? false,
    members: [
      { userId: 1, role: 'HOST', displayName: 'Hanna Prowadząca' },
      ...people.map(({ userId, displayName }) => ({
        userId,
        role: 'PARTICIPANT',
        ...(role === 'HOST' && { displayName }),
      })),
    ],
    tasks: [
      {
        taskId: 8,
        title: 'Wyszukiwanie binarne',
        position: 0,
        ...(role === 'PARTICIPANT' && { submitted: true, ownSubmissionId: 21 }),
      },
    ],
    ...(role === 'HOST' && {
      participantProgress: people.map(({ userId, number }) => ({
        userId,
        emailId: `p${userId}`,
        studentNumber: number,
        tasks: { 8: 'SUBMITTED' },
      })),
    }),
  };
}

const slots = [
  { key: 'SLOW', label: 'Liniowo', anchor: false },
  { key: 'MEDIUM', label: 'Binarnie', anchor: true },
];

const references = [
  { level: 'MEDIUM', cpuMs: 160, relativeTime: 1, lower: 0.98, upper: 1.02 },
  { level: 'SLOW', cpuMs: 350, relativeTime: 2.2, lower: 2, upper: 2.4 },
];

function ranking(entries: unknown[]) {
  return {
    taskId: 8,
    taskVersionId: 'v1',
    title: 'Wyszukiwanie binarne',
    status: 'READY',
    editableFiles: ['src/Solution.java'],
    rounds: 24,
    discardedRounds: 0,
    minimumRatio: 1.05,
    reason: null,
    entries,
    references,
    slots,
  };
}

const row = (relativeTime: number, extra: object) => ({
  mine: false,
  bestRank: 1,
  worstRank: 1,
  cpuMs: relativeTime * 160,
  relativeTime,
  lower: relativeTime * 0.95,
  upper: relativeTime * 1.05,
  ...extra,
});

/** The ranking as it reads, a row each: "Miejsce 1 ex aequo | Ania Nowak… | 25% szybciej | 125% 128 ms". */
function rowsOf(name: string) {
  return [
    ...screen
      .getByRole('list', { name })
      .querySelectorAll<HTMLElement>('.outcome-row'),
  ].map((row) =>
    [...row.children]
      .filter((cell) => !cell.matches('[aria-hidden]'))
      .map((cell) =>
        [...cell.childNodes]
          .map((part) => part.textContent?.trim())
          .filter(Boolean)
          .join(' '),
      )
      .filter(Boolean)
      .join(' | '),
  );
}

/** Each row's medal, in the same order. */
function medalsOf(name: string) {
  return [
    ...screen.getByRole('list', { name }).querySelectorAll('.outcome-row'),
  ].map(
    (row) =>
      row.querySelector('.outcome-place')?.getAttribute('data-medal') ?? null,
  );
}

function setup() {
  return render(
    <MemoryRouter initialEntries={['/lobbies/17']}>
      <Routes>
        <Route path="/lobbies/:lobbyId" element={<LobbyPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('runs the tests for the host and shows the chart and list with names and references', async () => {
  let requested = false;
  let reruns = 0;
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    // No live stream here: polling alone must settle down once everything is final.
    if (path === '/api/lobbies/17/events')
      return json({ code: 'NOT_FOUND' }, 404);
    if (path === '/api/lobbies/17/evaluate/again' && init?.method === 'POST') {
      reruns++;
      return json(finishedLobby('HOST', { evaluationRequested: true }));
    }
    if (path === '/api/lobbies/17/evaluate' && init?.method === 'POST') {
      requested = true;
      return json(finishedLobby('HOST', { evaluationRequested: true }));
    }
    if (path === '/api/lobbies/17')
      return json(finishedLobby('HOST', { evaluationRequested: requested }));
    if (path === '/api/lobbies/17/speed-rankings')
      return json([
        ranking([
          row(0.9, { userId: 2 }),
          row(2.1, { userId: 3, bestRank: 2, worstRank: 2 }),
        ]),
      ]);
    if (path === '/api/lobbies/17/submissions')
      return json(
        [2, 3, 4].map((userId) => ({
          id: 20 + userId,
          userId,
          taskId: 8,
          title: 'Wyszukiwanie binarne',
          submittedAt: '2026-12-14T15:00:00Z',
        })),
      );
    if (path === '/api/lobbies/17/grades')
      return json(
        [2, 3, 4].map((userId) => ({
          submissionId: 20 + userId,
          grade: {
            state: 'FINISHED',
            result: {
              status: userId === 4 ? 'WRONG_ANSWER' : 'ACCEPTED',
              publicTests: { passed: 1, total: 1 },
              hiddenTests: { passed: userId === 4 ? 0 : 2, total: 2 },
            },
          },
        })),
      );
    throw new Error('Unexpected request ' + path);
  });
  vi.stubGlobal('fetch', fetch);
  setup();

  await userEvent.click(
    await screen.findByRole('button', { name: /Uruchom testy/ }),
  );
  expect(
    await screen.findByRole('button', {
      name: 'Anna Nowak, Nr indeksu 100001: 111% szybkości wzorca, 11% szybciej. Otwórz kod',
    }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', {
      name: 'Wzorzec Binarnie: 100% szybkości wzorca',
    }),
  ).toBeVisible();

  // Place by place, then the references with none.
  expect(rowsOf('Ranking szybkości: Wyszukiwanie binarne')).toEqual([
    'Miejsce 1 | Anna Nowak Nr indeksu 100001 | 11% szybciej | 111% 144 ms',
    'Miejsce 2 | Bartek Kowalski Nr indeksu 100002 | 2,1× wolniej | 48% 336 ms',
    'Binarnie Wzorzec | punkt odniesienia | 100% 160 ms',
    'Liniowo Wzorzec | 2,2× wolniej | 45% 350 ms',
  ]);
  expect(
    screen.getByText(
      /^Najszybsze rozwiązanie: Anna Nowak, 11% szybciej niż wzorzec\. Im więcej procent/,
    ),
  ).toBeVisible();
  // Those without a place apart, under the ranking, each with the tests and the verdict.
  const unmeasured = within(
    screen.getByRole('region', { name: 'Bez miejsca w rankingu' }),
  );
  expect(
    unmeasured.getByText('Dawid Wójcik').closest('.outcome-row'),
  ).toHaveTextContent('1 z 3 testówBłędna odpowiedź');
  // The card at the top says how many passed and how many did not.
  expect(
    within(screen.getByRole('list', { name: 'Wyniki testów' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Zaliczone 2', 'Niezaliczone 1']);
  // Everyone is in the results once: no second table of the same people after the session.
  expect(
    screen.queryByRole('region', { name: 'Postęp uczestników' }),
  ).toBeNull();
  // Every participant's row opens their code, in the list's order.
  expect(
    screen.getByRole('link', {
      name: 'Anna Nowak, Nr indeksu 100001: otwórz kod',
    }),
  ).toHaveAttribute('href', '/lobbies/17/submissions/22');
  expect(
    unmeasured.getByRole('link', {
      name: 'Dawid Wójcik, Nr indeksu 100004: otwórz kod',
    }),
  ).toHaveAttribute('href', '/lobbies/17/submissions/24');
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: /Udostępnij wyniki/ }),
    ).toBeEnabled(),
  );

  // The host may run every test and the measurement again before sharing the results.
  await userEvent.click(
    screen.getByRole('button', { name: /Uruchom testy ponownie/ }),
  );
  await waitFor(() => expect(reruns).toBe(1));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: /Udostępnij wyniki/ }),
    ).toBeEnabled(),
  );

  // Finished data must not keep the page asking again and again.
  const calls = fetch.mock.calls.length;
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(fetch.mock.calls.length).toBe(calls);
});

it('shows a participant only themselves by name and the others as numbered participants', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/lobbies/17')
        return json(
          finishedLobby('PARTICIPANT', {
            evaluationRequested: true,
            resultsPublished: true,
          }),
        );
      if (path === '/api/lobbies/17/speed-rankings')
        return json([
          ranking([
            row(0.9, {}),
            row(1.3, { userId: 3, mine: true, bestRank: 2, worstRank: 2 }),
            row(2.1, { bestRank: 3, worstRank: 3 }),
          ]),
        ]);
      throw new Error('Unexpected request ' + path);
    }),
  );
  setup();

  expect(
    await screen.findByRole('button', {
      name: 'Uczestnik 1: 111% szybkości wzorca, 11% szybciej',
    }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', {
      name: 'Ty: 77% szybkości wzorca, 23% wolniej',
    }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', {
      name: 'Uczestnik 2: 48% szybkości wzorca, 2,1× wolniej',
    }),
  ).toBeVisible();
  // Their own result comes first, with why this place.
  const own = screen.getByText('Twoje miejsce').closest('.outcome-mine');
  expect(own).toHaveTextContent(
    '2.z 3Twoje miejsce: 2. z 31 osoba wyraźnie szybsza',
  );
  expect(own).toHaveTextContent('77%23% wolniej niż wzorzec208 ms');
  expect(screen.queryByText(/Anna Nowak|Bartek|Nr indeksu/)).toBeNull();
  expect(
    screen.queryByRole('button', { name: /Udostępnij wyniki/ }),
  ).toBeNull();
});

it('tells a participant to wait until the host shares the results', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/lobbies/17')
        return json(
          finishedLobby('PARTICIPANT', { evaluationRequested: true }),
        );
      throw new Error('Unexpected request ' + path);
    }),
  );
  setup();
  expect(
    await screen.findByText(/gdy prowadzący udostępni wyniki/),
  ).toBeVisible();
  expect(screen.queryByRole('figure')).toBeNull();
});

it('says aloud that the host has shared the results, to one who waited for it', async () => {
  const stream = liveStream();
  let shared = false;
  const fetch = vi.fn(async (path: string) => {
    if (path === '/api/lobbies/17/events') return stream.response;
    if (path === '/api/lobbies/17')
      return json(
        finishedLobby('PARTICIPANT', {
          evaluationRequested: true,
          resultsPublished: shared,
        }),
      );
    if (path === '/api/lobbies/17/speed-rankings') return json([]);
    return json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  setup();
  await screen.findByText(/gdy prowadzący udostępni wyniki/);
  const heard = () =>
    screen.getAllByRole('status').map(({ textContent }) => textContent);
  expect(heard()).not.toContain('Prowadzący udostępnił wyniki.');
  shared = true;
  await stream.send(
    'event: lobby\nid: 5\ndata: {"lobbyId":17,"version":5}\n\n',
  );
  await waitFor(() =>
    expect(heard()).toContain('Prowadzący udostępnił wyniki.'),
  );
});

it('says aloud that the results are ready, once the last grade is there', async () => {
  const stream = liveStream();
  let done = false;
  vi.stubGlobal(
    'fetch',
    publishedHostFetch([ranking([row(0.9, { userId: 2 })])], (path) => {
      if (path === '/api/lobbies/17/events') return stream.response;
      if (path === '/api/lobbies/17')
        return json(finishedLobby('HOST', { evaluationRequested: true }));
      if (path === '/api/lobbies/17/grades' && !done)
        return json(
          [22, 23].map((submissionId) => ({
            submissionId,
            grade: { state: 'RUNNING' },
          })),
        );
      return undefined;
    }),
  );
  setup();
  await screen.findByText('Sprawdzamy rozwiązania');
  const heard = () =>
    screen.getAllByRole('status').map(({ textContent }) => textContent);
  expect(heard()).not.toContain('Wyniki są gotowe do udostępnienia.');
  done = true;
  await stream.send(
    'event: lobby\nid: 5\ndata: {"lobbyId":17,"version":5}\n\n',
  );
  await waitFor(() =>
    expect(heard()).toContain('Wyniki są gotowe do udostępnienia.'),
  );
});

it('counts a check that was broken off apart, and says to make up for it before sharing', async () => {
  let retryable = true;
  vi.stubGlobal(
    'fetch',
    publishedHostFetch([ranking([row(0.9, { userId: 2 })])], (path) => {
      if (path === '/api/lobbies/17')
        return json(finishedLobby('HOST', { evaluationRequested: true }));
      if (path === '/api/lobbies/17/grades')
        return json(
          [22, 23].map((submissionId) => ({
            submissionId,
            grade: {
              state: 'FAILED',
              error: { code: 'GRADING_TIMEOUT', retryable },
            },
          })),
        );
      return undefined;
    }),
  );
  const first = setup();
  const legend = await screen.findByRole('list', { name: 'Wyniki testów' });
  expect(legend).toHaveTextContent('Bez oceny 2');
  expect(legend).not.toHaveTextContent('Niezaliczone');
  expect(
    screen.getByText(/Uruchom testy ponownie, zanim udostępnisz wyniki/),
  ).toBeVisible();
  first.unmount();
  // What the tests cannot make up for is not asked for.
  retryable = false;
  setup();
  await screen.findByRole('list', { name: 'Wyniki testów' });
  expect(screen.queryByText(/zanim udostępnisz wyniki/)).toBeNull();
});

it('comes back from a solution with the focus on its row', async () => {
  vi.stubGlobal(
    'fetch',
    publishedHostFetch([
      ranking([
        row(0.9, { userId: 2 }),
        row(1.4, { userId: 3, bestRank: 2, worstRank: 2 }),
      ]),
    ]),
  );
  Element.prototype.scrollIntoView ??= () => {};
  render(
    <MemoryRouter
      initialEntries={[
        { pathname: '/lobbies/17', state: { reviewedSubmission: 23 } },
      ]}
    >
      <Routes>
        <Route path="/lobbies/:lobbyId" element={<LobbyPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(document.activeElement).toHaveAttribute(
      'href',
      '/lobbies/17/submissions/23',
    ),
  );
});

function waitingLobby() {
  return {
    ...finishedLobby('HOST', {}),
    status: 'WAITING',
    participantProgress: [],
    members: [
      { userId: 1, role: 'HOST', displayName: 'Hanna Prowadząca' },
      { userId: 2, role: 'PARTICIPANT', displayName: 'Ada Testowa' },
    ],
  };
}

const anchorFiles = [
  { path: 'src/Solution.java', content: 'class Solution {}' },
];

function unconfigured() {
  return {
    ...ranking([]),
    status: 'UNCONFIGURED',
    rounds: 0,
    minimumRatio: null,
    references: [],
    editor: {
      project: [
        {
          path: 'src/Solution.java',
          type: 'EDITABLE',
          content: 'class Solution {}',
        },
      ],
      savedReferences: { MEDIUM: anchorFiles, SLOW: anchorFiles },
    },
  };
}

it('prepares the ranking from the saved references when the host starts the session', async () => {
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/lobbies/17/speed-rankings/8/prepare')
      return json([{ ...unconfigured(), status: 'PREPARED' }]);
    if (path === '/api/lobbies/17/start')
      return json({ ...waitingLobby(), status: 'ACTIVE' });
    if (path === '/api/lobbies/17') return json(waitingLobby());
    if (path === '/api/lobbies/17/speed-rankings' && !init?.body)
      return json([unconfigured()]);
    throw new Error('Unexpected request ' + path);
  });
  vi.stubGlobal('fetch', fetch);
  setup();

  await userEvent.click(
    await screen.findByRole('button', { name: 'Rozpocznij sesję' }),
  );
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      '/api/lobbies/17/start',
      expect.objectContaining({ method: 'POST' }),
    ),
  );
  const paths = fetch.mock.calls.map(([path]) => path);
  expect(
    paths.indexOf('/api/lobbies/17/speed-rankings/8/prepare'),
  ).toBeLessThan(paths.indexOf('/api/lobbies/17/start'));
  const prepare = fetch.mock.calls.find(
    ([path]) => path === '/api/lobbies/17/speed-rankings/8/prepare',
  )!;
  expect(JSON.parse(String(prepare[1]?.body))).toMatchObject({
    files: anchorFiles,
    references: { SLOW: anchorFiles },
  });
});

it('finds a failing saved reference while the lobby waits, and starts without it', async () => {
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/lobbies/17/speed-rankings/8/prepare')
      return json(
        { code: 'REFERENCE_FAILED', message: 'Wzorzec nie przechodzi testów.' },
        422,
      );
    if (path === '/api/lobbies/17/start')
      return json({ ...waitingLobby(), status: 'ACTIVE' });
    if (path === '/api/lobbies/17') return json(waitingLobby());
    if (path === '/api/lobbies/17/speed-rankings' && !init?.body)
      return json([unconfigured()]);
    throw new Error('Unexpected request ' + path);
  });
  vi.stubGlobal('fetch', fetch);
  setup();

  // The ranking is prepared while the host waits: the problem is told before the start.
  await screen.findByRole('button', { name: 'Rozpocznij sesję' });
  expect(
    await screen.findByText(
      'Ranking zadania „Wyszukiwanie binarne” nie jest gotowy',
    ),
  ).toBeVisible();
  expect(fetch).not.toHaveBeenCalledWith(
    '/api/lobbies/17/start',
    expect.anything(),
  );

  const prepared = fetch.mock.calls.length;
  await userEvent.click(
    screen.getByRole('button', { name: 'Rozpocznij sesję' }),
  );
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      '/api/lobbies/17/start',
      expect.objectContaining({ method: 'POST' }),
    ),
  );
  expect(
    fetch.mock.calls
      .slice(prepared)
      .some(([path]) => String(path).endsWith('/prepare')),
  ).toBe(false);
});

/** A host's finished lobby with shared results: nothing polls any more by itself. */
function publishedHostFetch(
  rankings: unknown[],
  extra?: (path: string) => Response | undefined,
) {
  return vi.fn(async (path: string) => {
    const answer = extra?.(path);
    if (answer) return answer;
    if (path === '/api/lobbies/17')
      return json(
        finishedLobby('HOST', {
          evaluationRequested: true,
          resultsPublished: true,
        }),
      );
    if (path === '/api/lobbies/17/speed-rankings') return json(rankings);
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
      return json(
        [2, 3].map((userId) => ({
          submissionId: 20 + userId,
          grade: {
            state: 'FINISHED',
            result: {
              status: 'ACCEPTED',
              publicTests: { passed: 1, total: 1 },
              hiddenTests: { passed: 2, total: 2 },
            },
          },
        })),
      );
    if (path === '/api/lobbies/17/events')
      return json({ code: 'NOT_FOUND' }, 404);
    throw new Error('Unexpected request ' + path);
  });
}

function liveStream() {
  const encoder = new TextEncoder();
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(value) {
      controller = value;
    },
  });
  return {
    response: new Response(body, {
      headers: { 'Content-Type': 'text/event-stream' },
    }),
    send: (text: string) =>
      act(async () => controller.enqueue(encoder.encode(text))),
  };
}

it('reloads the lobby, rankings, grades and submissions when the live version changes', async () => {
  const stream = liveStream();
  const fetch = publishedHostFetch(
    [
      ranking([
        row(0.9, { userId: 2 }),
        row(1.4, { userId: 3, bestRank: 2, worstRank: 2 }),
      ]),
    ],
    (path) => (path === '/api/lobbies/17/events' ? stream.response : undefined),
  );
  vi.stubGlobal('fetch', fetch);
  const view = setup();
  const count = (path: string) =>
    fetch.mock.calls.filter(([called]) => called === `/api/lobbies/17${path}`)
      .length;
  const resources = () =>
    ['', '/speed-rankings', '/submissions', '/grades'].map(count);

  expect(await screen.findByText('Udostępnione uczestnikom')).toBeVisible();
  expect(
    await screen.findAllByRole('link', { name: /otwórz kod$/ }),
  ).toHaveLength(2);
  await waitFor(() => expect(resources()).toEqual([1, 1, 1, 1]));
  expect(fetch).toHaveBeenCalledWith(
    '/api/lobbies/17/events',
    expect.objectContaining({
      headers: { Accept: 'text/event-stream', Authorization: 'Bearer token' },
    }),
  );

  // The version on connect may be newer than what the page loaded.
  await stream.send(
    'retry: 3000\nevent: lobby\nid: 4\ndata: {"lobbyId":17,"version":4}\n\n',
  );
  await waitFor(() => expect(resources()).toEqual([2, 2, 2, 2]));

  // Heartbeats and a repeated version change nothing.
  await stream.send(
    ': ping\n\nevent: lobby\nid: 4\ndata: {"lobbyId":17,"version":4}\n\n',
  );
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(resources()).toEqual([2, 2, 2, 2]);

  await stream.send('event: lobby\nid: 5\ndata: {"lobbyId":17,');
  await stream.send('"version":5}\n\n');
  await waitFor(() => expect(resources()).toEqual([3, 3, 3, 3]));

  const events = fetch.mock.calls.find(
    ([path]) => path === '/api/lobbies/17/events',
  ) as unknown[];
  view.unmount();
  expect((events[1] as RequestInit).signal!.aborted).toBe(true);
});

it('lists who handed nothing in under the ranking, once, with the student number', async () => {
  vi.stubGlobal(
    'fetch',
    publishedHostFetch([
      ranking([
        row(0.9, { userId: 2 }),
        row(1.4, { userId: 3, bestRank: 2, worstRank: 2 }),
      ]),
    ]),
  );
  setup();

  const outside = within(
    await screen.findByRole('region', { name: 'Bez miejsca w rankingu' }),
  );
  // Nothing to open there, so only the name, by what happened.
  expect(outside.getByText('Nie otwarto zadania')).toBeVisible();
  expect(outside.getByText(/Dawid Wójcik/)).toBeVisible();
  // The table of everyone tells it too, with the student number.
  const line = within(screen.getByRole('table', { name: '' })).getByRole(
    'row',
    { name: /Dawid Wójcik/ },
  );
  expect(line).toHaveTextContent('100004');
  expect(line).toHaveTextContent('0 z 1');
  // Under each name the student number, not the e-mail name.
  expect(screen.getByText('Nr indeksu 100001')).toBeVisible();
  expect(screen.queryByText('p2')).toBeNull();
});

const relationReferences = [
  { ...references[0], relation: 'EQUIVALENT' },
  { ...references[1], relation: 'SLOWER' },
];

it('says how fast each solution is, in one number, and groups the ranking by place', async () => {
  vi.stubGlobal(
    'fetch',
    publishedHostFetch([
      {
        ...ranking([
          row(0.8, { userId: 2, relation: 'FASTER' }),
          row(0.98, {
            userId: 3,
            relation: 'EQUIVALENT',
            bestRank: 2,
            worstRank: 3,
          }),
          row(1.03, {
            userId: 4,
            relation: 'UNDECIDED',
            bestRank: 2,
            worstRank: 3,
          }),
          row(2.1, {
            userId: 5,
            relation: 'SLOWER',
            bestRank: 3,
            worstRank: 4,
          }),
          row(2.5, {
            userId: 6,
            relation: 'SLOWER',
            bestRank: 5,
            worstRank: 5,
          }),
        ]),
        references: relationReferences,
        seed: 42,
      },
    ]),
  );
  setup();

  expect(
    await screen.findByRole('button', {
      name: 'Dawid Wójcik, Nr indeksu 100004: 97% szybkości wzorca, podobnie szybko',
    }),
  ).toBeVisible();
  // One number everywhere, more is faster, and the words agree with it. A difference the
  // measurement cannot confirm is not told as one. A shared place stands in each of its rows.
  expect(rowsOf('Ranking szybkości: Wyszukiwanie binarne')).toEqual([
    'Miejsce 1 | Anna Nowak Nr indeksu 100001 | 25% szybciej | 125% 128 ms',
    'Miejsce 2 ex aequo | Bartek Kowalski Nr indeksu 100002 | tak samo szybko | 102% 157 ms',
    'Miejsce 2 ex aequo | Dawid Wójcik Nr indeksu 100004 | podobnie szybko | 97% 165 ms',
    'Miejsce 3 | Uczestnik #5 | 2,1× wolniej | 48% 336 ms',
    'Miejsce 5 | Uczestnik #6 | 2,5× wolniej | 40% 400 ms',
    'Binarnie Wzorzec | punkt odniesienia | 100% 160 ms',
    'Liniowo Wzorzec | 2,2× wolniej | 45% 350 ms',
  ]);
  expect(medalsOf('Ranking szybkości: Wyszukiwanie binarne')).toEqual([
    'gold',
    'silver',
    'silver',
    'bronze',
    null,
    null,
    null,
  ]);
  // The chart in the same order, the same places under its bars.
  const texts = (selector: string) =>
    [...document.querySelectorAll(selector)].map((item) => item.textContent);
  expect(texts('.outcome-chart-name')).toEqual([
    'Anna',
    'Bartek',
    'Dawid',
    'Uczestnik #5',
    'Uczestnik #6',
    'Binarnie',
    'Liniowo',
  ]);
  expect(texts('.outcome-chart-place')).toEqual([
    '1. miejsce',
    '2. miejsce ex aequo',
    '3. miejsce',
    '5. miejsce',
    'wzorce',
  ]);
  // What 100% is stands over the chart; what a place means and the measurement's own numbers
  // are folded away.
  expect(screen.getByText(/100% to wzorzec „Binarnie”\.$/)).toBeVisible();
  expect(
    screen.getByText(
      'Miejsce mówi, ile osób było wyraźnie szybszych: 2. miejsce to 1 osoba, 3. miejsce to 2 osoby.',
    ),
  ).toBeInTheDocument();
  const explain = screen.getByRole('button', { name: 'Jak to mierzymy?' });
  const measured = screen.getByText(/biegło 24 rundy na zmianę/);
  expect(explain).toHaveAttribute('aria-expanded', 'false');
  expect(measured).not.toBeVisible();
  await userEvent.click(explain);
  expect(explain).toHaveAttribute('aria-expanded', 'true');
  expect(measured).toBeVisible();
  await userEvent.click(explain);
  expect(measured).not.toBeVisible();

  // The anchor runs 160 ms: the host learns that larger inputs sharpen the ranking.
  expect(screen.getByText(/Wzorzec działa tylko 160 ms/)).toBeVisible();
});

it('calls a reference saved without a name „Wzorzec 1”, once', async () => {
  vi.stubGlobal(
    'fetch',
    publishedHostFetch([
      {
        ...ranking([row(0.8, { userId: 2, relation: 'FASTER' })]),
        // No name from the author: the task saved it under its number.
        slots: [{ key: 'MEDIUM', label: 'Wzorzec 1', anchor: true }],
        references: [references[0]],
      },
    ]),
  );
  setup();

  // The bar, the sentence over the chart and the ranking row: never „Wzorzec „Wzorzec 1””.
  expect(
    await screen.findByRole('button', {
      name: 'Wzorzec 1: 100% szybkości wzorca',
    }),
  ).toBeVisible();
  expect(screen.getByText(/100% to wzorzec 1\.$/)).toBeVisible();
  expect(rowsOf('Ranking szybkości: Wyszukiwanie binarne').at(-1)).toBe(
    'Wzorzec 1 | punkt odniesienia | 100% 160 ms',
  );
});

it('shows a participant their medal and the relations without names or the host’s hint', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/lobbies/17')
        return json(
          finishedLobby('PARTICIPANT', {
            evaluationRequested: true,
            resultsPublished: true,
          }),
        );
      if (path === '/api/lobbies/17/speed-rankings')
        return json([
          {
            ...ranking([
              row(0.9, { relation: 'UNDECIDED' }),
              row(0.95, { userId: 3, mine: true, relation: 'EQUIVALENT' }),
            ]),
            references: relationReferences,
          },
        ]);
      if (path === '/api/lobbies/17/submissions/21/grading')
        return json({ state: 'QUEUED' });
      if (path === '/api/lobbies/17/events')
        return json({ code: 'NOT_FOUND' }, 404);
      throw new Error('Unexpected request ' + path);
    }),
  );
  setup();

  expect(
    await screen.findByRole('button', {
      name: 'Ty: 105% szybkości wzorca, tak samo szybko',
    }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', {
      name: 'Uczestnik 1: 111% szybkości wzorca, podobnie szybko',
    }),
  ).toBeVisible();
  const names = [...document.querySelectorAll('.outcome-chart-name')].map(
    (name) => name.textContent,
  );
  expect(names).toEqual(['Uczestnik 1', 'Ty', 'Binarnie', 'Liniowo']);
  const own = screen.getByText('Twoje miejsce').closest('.outcome-mine')!;
  expect(own).toHaveTextContent(
    '1.z 2Twoje miejsce: 1. z 2Nikt nie był wyraźnie szybszyDzielisz to miejsce z 1 osobą.',
  );
  expect(own).toHaveAttribute('data-medal', 'gold');
  expect(screen.queryByText(/uruchomienie Javy/)).toBeNull();
  expect(screen.queryByText(/Anna Nowak|Bartek/)).toBeNull();
});

it('gives the host no precision hint when the reference runs long enough', async () => {
  vi.stubGlobal(
    'fetch',
    publishedHostFetch([
      {
        ...ranking([row(0.9, { userId: 2 })]),
        references: [
          { ...references[0], cpuMs: 820 },
          { ...references[1], cpuMs: 1800 },
        ],
      },
    ]),
  );
  setup();
  expect(
    await screen.findByRole('button', {
      name: 'Anna Nowak, Nr indeksu 100001: 111% szybkości wzorca, 11% szybciej. Otwórz kod',
    }),
  ).toBeVisible();
  expect(screen.queryByText(/uruchomienie Javy/)).toBeNull();
});

it('tells a participant why they are not in the ranking', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/lobbies/17')
        return json(
          finishedLobby('PARTICIPANT', {
            evaluationRequested: true,
            resultsPublished: true,
          }),
        );
      if (path === '/api/lobbies/17/speed-rankings')
        return json([ranking([row(0.9, {}), row(1.4, {})])]);
      if (path === '/api/lobbies/17/submissions/21/grading')
        return json({ state: 'QUEUED' });
      if (path === '/api/lobbies/17/events')
        return json({ code: 'NOT_FOUND' }, 404);
      throw new Error('Unexpected request ' + path);
    }),
  );
  setup();
  expect(
    await screen.findByText(/^Twojego rozwiązania nie ma w rankingu/),
  ).toBeVisible();
  expect(screen.queryByText('Twoje miejsce')).toBeNull();
});

it('says in place that the tests are starting again, on the pressed button only', async () => {
  let answer: ((response: Response) => void) | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/lobbies/17/evaluate/again' && init?.method === 'POST')
        return new Promise<Response>((resolve) => (answer = resolve));
      if (path === '/api/lobbies/17')
        return json(finishedLobby('HOST', { evaluationRequested: true }));
      if (path === '/api/lobbies/17/speed-rankings')
        return json([ranking([row(0.9, { userId: 2 })])]);
      if (path === '/api/lobbies/17/submissions')
        return json([
          {
            id: 22,
            userId: 2,
            taskId: 8,
            title: 'Wyszukiwanie binarne',
            submittedAt: '2026-12-14T15:00:00Z',
          },
        ]);
      if (path === '/api/lobbies/17/grades')
        return json([
          {
            submissionId: 22,
            grade: {
              state: 'FINISHED',
              result: {
                status: 'ACCEPTED',
                publicTests: { passed: 1, total: 1 },
                hiddenTests: { passed: 2, total: 2 },
              },
            },
          },
        ]);
      return json({ code: 'NOT_FOUND' }, 404);
    }),
  );
  setup();
  const share = await screen.findByRole('button', {
    name: 'Udostępnij wyniki',
  });
  const again = screen.getByRole('button', { name: 'Uruchom testy ponownie' });
  await waitFor(() => expect(again).toBeEnabled());

  await userEvent.click(again);
  // The same button, only its words change; the other one waits with its own words.
  expect(again).toHaveAttribute('aria-busy', 'true');
  expect(again).toBeDisabled();
  expect(again).toHaveAccessibleName(/^Uruchamianie/);
  expect(share).toBeDisabled();
  expect(share).not.toHaveAttribute('aria-busy');
  expect(share).toHaveAccessibleName('Udostępnij wyniki');

  await act(async () =>
    answer?.(json(finishedLobby('HOST', { evaluationRequested: true }))),
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Uruchom testy ponownie' }),
    ).toBeEnabled(),
  );
});

it('says nothing about missing references while the results load, and links to the method', async () => {
  let answer: ((response: Response) => void) | undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/lobbies/17')
        return json(
          finishedLobby('PARTICIPANT', {
            evaluationRequested: true,
            resultsPublished: true,
          }),
        );
      if (path === '/api/lobbies/17/speed-rankings')
        return new Promise<Response>((resolve) => (answer = resolve));
      return json({ code: 'NOT_FOUND' }, 404);
    }),
  );
  setup();
  await waitFor(() => expect(answer).toBeDefined());
  expect(screen.queryByText(/nie miało rozwiązań wzorcowych/)).toBeNull();

  await act(async () =>
    answer?.(json([ranking([row(0.9, { userId: 2, mine: true })])])),
  );
  await userEvent.click(await screen.findByText('Jak to mierzymy?'));
  expect(
    screen.getByRole('link', { name: /Dokładny opis: jak mierzymy szybkość/ }),
  ).toHaveAttribute('href', '/jak-mierzymy-szybkosc');
  expect(screen.queryByText(/nie miało rozwiązań wzorcowych/)).toBeNull();
});
