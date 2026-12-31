import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom';
import { HistoryMove } from '../src/app/historyMove';
import {
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest';
import { session } from '../src/features/auth/session';
import CreateLobbyPage from '../src/features/lobby/CreateLobbyPage';
import { JoinLobbyPage } from '../src/features/lobby/JoinLobbyPage';
import { LobbyPage } from '../src/features/lobby/LobbyPage';
import LobbyWorkspacePage from '../src/features/lobby/LobbyWorkspacePage';
import { MyLobbiesPage } from '../src/features/lobby/MyLobbiesPage';
import SubmissionReviewPage from '../src/features/lobby/SubmissionReviewPage';
import { sessionDefaults } from '../src/features/lobby/sessionDefaults';
import { loadJavaEditor } from '../src/features/workspace/javaEditorAhead';

// The wizard is drawn without waiting for the code editor: here its code is there from the start.
beforeAll(() => loadJavaEditor());

/** A method signature shown in colour (its text split into parts). */
function signature(text: string) {
  return screen.getByText(
    (_, element) =>
      !!element?.matches('.method-signature') && element.textContent === text,
  );
}

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
    content,
    onChange,
  }: {
    file?: { path: string; role: string };
    files?: { path: string; content: string }[];
    content?: string;
    onChange: (path: string, content: string) => void;
  }) =>
    file && (
      <textarea
        key={file.path}
        aria-label={file.path}
        aria-readonly={file.role === 'READ_ONLY' || undefined}
        readOnly={file.role === 'READ_ONLY'}
        defaultValue={files?.find(({ path }) => path === file.path)?.content}
        value={content}
        onChange={(event) => onChange(file.path, event.target.value)}
      />
    ),
}));

const waiting = {
  id: 17,
  name: 'Java',
  joinCode: 'ABCD1234',
  status: 'WAITING',
  maxParticipants: 2,
  durationMinutes: 30,
  endsAt: null,
  allowedLanguages: ['JAVA'],
  members: [{ userId: 1, role: 'HOST' }],
  tasks: [{ taskId: 8, title: 'Policz samogłoski', position: 0 }],
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

/**
 * Answers the form's requests in order with `ordered`. The grading estimate of „Utwórz
 * lobby” asks for /api/capacity by itself: it gets no answer and stays hidden.
 */
function stubFormFetch(ordered: Mock) {
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) =>
    path === '/api/capacity'
      ? Promise.resolve(json({ code: 'NOT_FOUND' }, 404))
      : path.startsWith('/api/tasks/mine')
        ? Promise.resolve(json({ content: [], page: { totalPages: 0 } }))
        : // Which lobbies there are, read on the last step.
          path === '/api/lobbies' && init?.method !== 'POST'
          ? Promise.resolve(json([]))
          : ordered(path, init),
  );
}

/** „Utwórz lobby” is a wizard: a step opens from the step bar, by its name. */
async function openStep(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  await user.click(
    screen.getByRole('button', { name: new RegExp(`^Krok \\d+: ${name}`) }),
  );
}

/** As App has it: the routes are given their location, the kind of move is read above them. */
function LobbyRoutes() {
  const navigate = useNavigate();
  return (
    <HistoryMove value={useNavigationType() === 'POP'}>
      <button type="button" onClick={() => void navigate(-1)}>
        Wstecz w przeglądarce
      </button>
      <Routes location={useLocation()}>
        <Route path="/lobbies" element={<MyLobbiesPage />} />
        <Route path="/lobbies/new" element={<CreateLobbyPage />} />
        <Route path="/lobbies/join" element={<JoinLobbyPage />} />
        <Route path="/lobbies/:lobbyId" element={<LobbyPage />} />
        <Route
          path="/lobbies/:lobbyId/submissions/:submissionId"
          element={<SubmissionReviewPage />}
        />
        <Route
          path="/lobbies/:lobbyId/tasks/:taskId"
          element={<LobbyWorkspacePage />}
        />
      </Routes>
    </HistoryMove>
  );
}

/** What „Moje lobby” says when there is none. */
const noLobbies = 'Nie masz jeszcze żadnego lobby';

function setup(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <LobbyRoutes />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(session, 'getAccessToken').mockReturnValue('participant-token');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('reads the invite and retries after a full lobby error', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  fetch
    .mockResolvedValueOnce(json({ code: 'LOBBY_FULL' }, 409))
    .mockResolvedValueOnce(json({ ...waiting, role: 'PARTICIPANT' }))
    .mockResolvedValue(json({ ...waiting, role: 'PARTICIPANT' }));

  setup('/lobbies/join?code=ABCD1234');
  expect(screen.getByLabelText('Kod zaproszenia')).toHaveValue('ABCD1234');

  await userEvent.click(screen.getByRole('button', { name: 'Dołącz' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'W lobby zabrakło wolnych miejsc.',
  );

  await userEvent.click(screen.getByRole('button', { name: 'Dołącz' }));
  expect(await screen.findByRole('heading', { name: 'Java' })).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Rozpocznij sesję' }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith(
    '/api/lobbies/join',
    expect.objectContaining({ body: '{"code":"ABCD1234"}' }),
  );
});

it('shows the invite code as tiles, also from a pasted link', async () => {
  vi.stubGlobal('fetch', vi.fn());
  setup('/lobbies/join');
  const field = screen.getByLabelText('Kod zaproszenia');
  const tiles = () =>
    [...document.querySelectorAll('.lobby-code-tile')]
      .map((tile) => tile.textContent || '·')
      .join('');

  const join = screen.getByRole('button', { name: 'Dołącz' });
  await userEvent.type(field, 'K7Q');
  expect(tiles()).toBe('K7Q·····');
  // Join lights up only once the whole code is there.
  expect(join).not.toHaveAttribute('data-ready');
  await userEvent.type(field, '2M4PZ');
  expect(join).toHaveAttribute('data-ready');

  // A link becomes its code at once, also from the middle of a message.
  await userEvent.clear(field);
  await userEvent.click(field);
  await userEvent.paste('http://localhost/lobbies/join?code=AB12CD34');
  expect(field).toHaveValue('AB12CD34');
  expect(tiles()).toBe('AB12CD34');
  await userEvent.clear(field);
  await userEvent.click(field);
  await userEvent.paste('Kod do lobby: K7Q2 M4PZ, zaczynamy o 10');
  expect(field).toHaveValue('K7Q2M4PZ');

  // A phone's keyboard puts a copied message in as typed text, without pasting.
  for (const message of [
    'Kod: AB12 CD34',
    'Kod AB12 CD34',
    'Dołącz: http://localhost/lobbies/join?code=AB12CD34 do zobaczenia',
  ]) {
    await userEvent.clear(field);
    fireEvent.change(field, { target: { value: message } });
    expect(field).toHaveValue('AB12CD34');
  }
  await userEvent.clear(field);
  fireEvent.change(field, { target: { value: 'https://example.com/a' } });
  expect(field).toHaveValue('');
  expect(tiles()).toBe('········');
  expect(document.querySelector('.join-note')).toHaveTextContent(/link/i);
});

it('changes a typed character by its tile before the code is whole', async () => {
  vi.stubGlobal('fetch', vi.fn());
  setup('/lobbies/join');
  const field = screen.getByLabelText('Kod zaproszenia');
  const tiles = [...document.querySelectorAll('.lobby-code-tile')];
  tiles.forEach((tile, index) =>
    vi
      .spyOn(tile, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(index * 70, 0, 64, 72)),
  );
  const user = userEvent.setup();
  await user.type(field, 'K7Q');

  // Under the mouse a character is a button; an empty place is not.
  await user.pointer({ target: field, coords: { clientX: 100, clientY: 30 } });
  expect(tiles[1]).toHaveAttribute('data-hovered');
  await user.pointer({ target: field, coords: { clientX: 380, clientY: 30 } });
  expect(document.querySelector('[data-hovered]')).toBeNull();

  await user.pointer([
    {
      keys: '[MouseLeft]',
      target: field,
      coords: { clientX: 100, clientY: 30 },
    },
  ]);
  expect(tiles[1]).toHaveAttribute('data-selected');
  // Once changed, typing goes on from the end of the code.
  await user.keyboard('9');
  expect(field).toHaveValue('K9Q');
  await user.keyboard('2M');
  expect(field).toHaveValue('K9Q2M');
});

it('makes a character a button as soon as it is typed under a mouse at rest', async () => {
  vi.stubGlobal('fetch', vi.fn());
  setup('/lobbies/join');
  const field = screen.getByLabelText('Kod zaproszenia');
  const tiles = [...document.querySelectorAll('.lobby-code-tile')];
  tiles.forEach((tile, index) =>
    vi
      .spyOn(tile, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(index * 70, 0, 64, 72)),
  );
  const user = userEvent.setup();
  await user.type(field, 'K');
  const at = { target: field, coords: { clientX: 100, clientY: 30 } };
  await user.pointer(at);
  expect(tiles[1]).not.toHaveAttribute('data-hovered');
  await user.keyboard('7');
  expect(tiles[1]).toHaveAttribute('data-hovered');

  // It gives way as long as it is held, and is then the one to change.
  await user.pointer({ keys: '[MouseLeft>]', ...at });
  expect(tiles[1]).toHaveAttribute('data-pressed');
  await user.pointer({ keys: '[/MouseLeft]', ...at });
  expect(document.querySelector('[data-pressed]')).toBeNull();
  expect(tiles[1]).toHaveAttribute('data-selected');
  await user.keyboard('9');
  expect(field).toHaveValue('K9');
});

it('says what the code is missing instead of a dead button', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/join');
  const field = screen.getByLabelText('Kod zaproszenia');
  const join = screen.getByRole('button', { name: 'Dołącz' });

  await userEvent.click(join);
  expect(screen.getByRole('alert')).toHaveTextContent('Najpierw wpisz kod');
  expect(field).toHaveFocus();
  await userEvent.keyboard('K7Q2M4');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await userEvent.click(join);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Brakuje jeszcze 2 znaków.',
  );
  expect(field).toHaveFocus();
  await userEvent.keyboard('P{Enter}');
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Brakuje jeszcze 1 znaku.',
  );
  // No code has an O: said at once, as help, before the server would refuse it.
  await userEvent.keyboard('O');
  expect(field).toHaveAccessibleDescription(
    'W kodach nie ma O, 0, I, 1 ani L.',
  );

  await userEvent.clear(field);
  await userEvent.click(field);
  // Said at once, and not left in the field unseen: the code typed next is only the code.
  await userEvent.paste('https://example.com/zaproszenie');
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Ten link nie prowadzi do lobby.',
  );
  expect(field).toHaveValue('');
  await userEvent.paste('https://codelobby.pl/lobbies/17');
  expect(screen.getByRole('alert')).toHaveTextContent(
    'To adres samego lobby, a nie zaproszenie.',
  );
  await userEvent.keyboard('K7Q2');
  expect(field).toHaveValue('K7Q2');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

it('sends the code that the tiles show when something has stuck to it in the address', async () => {
  const fetch = vi.fn().mockResolvedValue(json({ code: 'NOT_FOUND' }, 404));
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/join?code=K7Q2M4PZ.');
  expect(screen.getByLabelText('Kod zaproszenia')).toHaveValue('K7Q2M4PZ');
});

it('shows someone who has not joined the way in, not the same request again', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => json({ code: 'LOBBY_ACCESS_DENIED' }, 403)),
  );
  setup('/lobbies/17');
  expect(await screen.findByText('Nie jesteś w tym lobby')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Dołącz kodem' })).toHaveAttribute(
    'href',
    '/lobbies/join',
  );
  expect(
    screen.queryByRole('button', { name: 'Spróbuj ponownie' }),
  ).not.toBeInTheDocument();
});

it('lets the host give everyone more time, and says until when it goes on now', async () => {
  const at = (minutes: number) =>
    new Date(Date.now() + minutes * 60_000).toISOString();
  let endsAt = at(4);
  const active = () => ({
    ...waiting,
    role: 'HOST',
    status: 'ACTIVE',
    durationMinutes: 60,
    endsAt,
  });
  const fetch = vi.fn(async (path: string) => {
    if (path === '/api/lobbies/17/extend') {
      endsAt = at(14);
      return json(active());
    }
    if (path === '/api/lobbies/17') return json(active());
    return json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');
  const user = userEvent.setup();
  expect(await screen.findByText('Zostało 4 min')).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Dodaj czas' }));
  // The question takes the keyboard to the answer that changes nothing, and gives it back.
  expect(screen.getByRole('button', { name: 'Anuluj' })).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Anuluj' }));
  expect(screen.getByRole('button', { name: 'Dodaj czas' })).toHaveFocus();

  await user.click(screen.getByRole('button', { name: 'Dodaj czas' }));
  await user.click(screen.getByRole('button', { name: 'Dodaj 10 minut' }));
  expect(await screen.findByText('Zostało 14 min')).toBeVisible();
  expect(fetch).toHaveBeenCalledWith(
    '/api/lobbies/17/extend',
    expect.objectContaining({ method: 'POST', body: '{"minutes":10}' }),
  );
  expect(screen.getByText(/^Dodano 10 minut\. Koniec o /)).toBeInTheDocument();
});

it('keeps the code at hand for the late while the session runs', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      path === '/api/lobbies/17'
        ? json({
            ...waiting,
            role: 'HOST',
            status: 'ACTIVE',
            maxParticipants: 5,
            endsAt: new Date(Date.now() + 600_000).toISOString(),
          })
        : json({ code: 'NOT_FOUND' }, 404),
    ),
  );
  setup('/lobbies/17');
  expect(
    await screen.findByRole('button', { name: /^Skopiuj kod/ }),
  ).toBeVisible();
  expect(
    screen.getByText('Jeszcze nikt nie dołączył. Kod działa do końca sesji.'),
  ).toBeVisible();
});

it('deletes a lobby not started yet only after a question, and goes back to the list', async () => {
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/lobbies/17' && init?.method === 'DELETE')
      return new Response(null, { status: 204 });
    if (path === '/api/lobbies/17') return json({ ...waiting, role: 'HOST' });
    if (path === '/api/lobbies') return json([]);
    return json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');
  const user = userEvent.setup();
  const deleted = () =>
    fetch.mock.calls.filter(([, init]) => init?.method === 'DELETE');
  await user.click(await screen.findByRole('button', { name: 'Usuń lobby' }));
  const question = within(
    screen.getByRole('dialog', { name: 'Usunąć to lobby?' }),
  );
  expect(question.getByRole('button', { name: 'Anuluj' })).toHaveFocus();
  expect(deleted()).toHaveLength(0);
  await user.click(question.getByRole('button', { name: 'Usuń lobby' }));
  expect(await screen.findByText(noLobbies)).toBeVisible();
  expect(deleted()).toHaveLength(1);
});

it('lets a participant out of the waiting room', async () => {
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/lobbies/17/members/me' && init?.method === 'DELETE')
      return new Response(null, { status: 204 });
    if (path === '/api/lobbies/17')
      return json({ ...waiting, role: 'PARTICIPANT' });
    if (path === '/api/lobbies') return json([]);
    return json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');
  await userEvent.click(
    await screen.findByRole('button', { name: 'Opuść lobby' }),
  );
  expect(await screen.findByText(noLobbies)).toBeVisible();
});

it('tells someone who comes after the end why they cannot join', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      json(
        {
          code: 'LOBBY_NOT_WAITING',
          message: 'Lobby must be waiting',
          timestamp: '',
        },
        409,
      ),
    ),
  );
  setup('/lobbies/join');
  await userEvent.type(
    screen.getByLabelText('Kod zaproszenia'),
    'ABCD2345{Enter}',
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Ta sesja już się skończyła. Zapytaj prowadzącego o nowy kod.',
  );
});

it('keeps a wrong code selected to type it anew', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(json({ code: 'LOBBY_NOT_FOUND' }, 404)),
  );
  setup('/lobbies/join');
  const field = screen.getByLabelText('Kod zaproszenia');
  await userEvent.type(field, 'ABCD2345{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Nie znaleziono lobby o tym kodzie. Kliknij znak, żeby go poprawić.',
  );
  expect(field).toHaveFocus();
  expect(field).toBeInvalid();
  expect(
    document.querySelectorAll('.lobby-code-tile[data-marked]'),
  ).toHaveLength(8);

  // The error goes with the first character typed over the wrong code.
  await userEvent.keyboard('K');
  expect(field).toHaveValue('K');
  expect(field).toBeValid();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('fixes single characters of the code in the middle', async () => {
  vi.stubGlobal('fetch', vi.fn());
  setup('/lobbies/join');
  const field = screen.getByLabelText('Kod zaproszenia');

  await userEvent.type(field, 'K7Q2M4PZ');
  // Arrows walk the tiles: six steps back select the third character.
  await userEvent.keyboard('{ArrowLeft>6/}');
  expect(
    document.querySelector('.lobby-code-tile[data-selected]'),
  ).toHaveTextContent('Q');

  await userEvent.keyboard('{Backspace}');
  expect(field).toHaveValue('K72M4PZ');
  await userEvent.keyboard('9');
  expect(field).toHaveValue('K792M4PZ');
  // The code is full again: typing at the caret overwrites instead of pushing a character out.
  await userEvent.keyboard('A');
  expect(field).toHaveValue('K79AM4PZ');
  expect(
    document.querySelector('.lobby-code-tile[data-selected]'),
  ).toHaveTextContent('M');
  // A selected character is replaced, and the next one gets selected.
  await userEvent.keyboard('B');
  expect(field).toHaveValue('K79AB4PZ');
});

it('lets the host start the session and open the task', async () => {
  const host = {
    ...waiting,
    role: 'HOST',
    members: [
      ...waiting.members,
      { userId: 2, role: 'PARTICIPANT', displayName: 'Ada' },
    ],
  };
  const active = { ...host, status: 'ACTIVE' };
  let started = false;
  const fetch = vi.fn(async (path: string) => {
    if (path === '/api/lobbies/17/start') {
      started = true;
      return json(active);
    }
    if (path === '/api/lobbies/17') return json(started ? active : host);
    // The live stream is not part of this flow.
    return json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);

  setup('/lobbies/17');
  await userEvent.click(
    await screen.findByRole('button', { name: 'Rozpocznij sesję' }),
  );

  expect(
    await screen.findByRole('link', { name: /Policz samogłoski/ }),
  ).toHaveAttribute('href', '/lobbies/17/tasks/8');
  expect(fetch).toHaveBeenCalledWith(
    '/api/lobbies/17/start',
    expect.objectContaining({ method: 'POST' }),
  );
});

it('shows the host saved student numbers next to participant names and task status', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() =>
      Promise.resolve(
        json({
          ...waiting,
          role: 'HOST',
          status: 'ACTIVE',
          maxParticipants: 3,
          members: [
            ...waiting.members,
            { userId: 37, role: 'PARTICIPANT', displayName: 'Ada Testowa' },
            { userId: 38, role: 'PARTICIPANT' },
          ],
          tasks: [
            ...waiting.tasks,
            { taskId: 19, title: 'Zsumuj liczby', position: 1 },
            { taskId: 12, title: 'Odwróć napis', position: 2 },
          ],
          participantProgress: [
            {
              userId: 37,
              emailId: '123439',
              studentNumber: '001234',
              tasks: { 8: 'SUBMITTED', 19: 'OPENED' },
            },
          ],
        }),
      ),
    ),
  );

  setup('/lobbies/17');
  const table = await screen.findByRole('table');
  const tasks = screen.getByRole('heading', { name: 'Zadania' });
  expect(
    tasks.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    within(table)
      .getAllByRole('columnheader')
      .map((header) => header.textContent),
  ).toEqual([
    'Uczestnik',
    'Numer indeksu',
    'Zadanie 1',
    'Zadanie 2',
    'Zadanie 3',
  ]);
  const row = within(table).getByRole('row', { name: /Ada Testowa/ });
  expect(within(row).getByRole('cell', { name: '001234' })).toBeVisible();
  expect(within(row).getByText('123439')).toBeVisible();
  const unnamed = within(table).getByRole('row', { name: /Uczestnik #38/ });
  expect(within(unnamed).getByRole('cell', { name: '—' })).toBeVisible();
  expect(
    within(row)
      .getAllByRole('cell')
      .slice(1)
      .map((cell) => cell.textContent),
  ).toEqual(['Oddane', 'W trakcie', 'Nie otwarto']);
  expect(within(table).queryByText('Prowadzący #1')).not.toBeInTheDocument();
});

it('accepts a full invitation link in the join form', async () => {
  const fetch = vi
    .fn()
    .mockImplementation(() =>
      Promise.resolve(json({ ...waiting, role: 'PARTICIPANT' })),
    );
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/join');
  const user = userEvent.setup();
  await user.type(
    screen.getByLabelText('Kod zaproszenia'),
    'http://localhost:5173/lobbies/join?code=abcd1234',
  );
  await user.click(screen.getByRole('button', { name: 'Dołącz' }));
  expect(await screen.findByRole('heading', { name: 'Java' })).toBeVisible();
  expect(fetch).toHaveBeenCalledWith(
    '/api/lobbies/join',
    expect.objectContaining({ body: '{"code":"ABCD1234"}' }),
  );
});

it('sends editable files only and handles a Runner error and retry', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  fetch
    .mockResolvedValueOnce(
      json({
        language: 'JAVA',
        taskVersionId: 'version-8',
        title: 'Policz samogłoski',
        description: 'Zaimplementuj metodę.',
        files: [
          { path: 'src/Solution.java', type: 'EDITABLE', content: 'solution' },
          {
            path: 'src/tools/Helpers.java',
            type: 'READ_ONLY',
            content: 'helper',
          },
        ],
        publicTests: [{ testId: 'public-1' }],
      }),
    )
    .mockResolvedValueOnce(json({ code: 'RUNNER_UNAVAILABLE' }, 503))
    .mockResolvedValueOnce(
      json({
        taskVersionId: 'version-8',
        result: {
          status: 'ACCEPTED',
          passedTests: 1,
          totalTests: 1,
          testResults: [
            {
              testId: 'public-1',
              status: 'ACCEPTED',
              input: null,
              expectedOutput: null,
              actualOutput: null,
            },
          ],
        },
      }),
    );

  setup('/lobbies/17/tasks/8');
  const folderToggle = await screen.findByText('tools');
  await userEvent.click(folderToggle);
  expect(folderToggle.closest('details')).not.toHaveAttribute('open');
  await userEvent.click(folderToggle);
  await userEvent.click(
    await screen.findByRole('button', { name: /Helpers\.java/ }),
  );
  expect(screen.getByRole('tab', { name: 'Helpers.java' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(
    await screen.findByRole('textbox', { name: 'src/tools/Helpers.java' }),
  ).toHaveAttribute('aria-readonly', 'true');

  await userEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Serwer testów jest chwilowo niedostępny.',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(await screen.findByText('1 test zaliczony')).toBeVisible();
  await waitFor(() =>
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/lobbies/17/tasks/8/run',
      expect.objectContaining({
        body: JSON.stringify({
          taskVersionId: 'version-8',
          files: [{ path: 'src/Solution.java', content: 'solution' }],
          language: 'JAVA',
        }),
      }),
    ),
  );
});

it('imports Java sources with project paths and sends their contents when creating the task', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json({ id: 8 }, 201))
    .mockResolvedValueOnce(json({ id: 17 }, 201));
  stubFormFetch(fetch);
  setup('/lobbies/new');

  const user = userEvent.setup();
  await openStep(user, 'Zadanie');
  await user.click(screen.getByRole('radio', { name: 'Puste zadanie' }));
  await openStep(user, 'Pliki projektu');
  const solution = 'package demo;\nclass Solution {}';
  const tests =
    'package demo;\nimport codelobby.testing.Cases;\npublic class PublicTests { public static void main(String[] args) throws Exception { try (var cases = new Cases()) { cases.equal("public-1", 1, 1); } } }';
  await user.upload(screen.getByLabelText('Pliki Java do importu'), [
    new File([solution], 'Solution.java'),
    new File([tests], 'PublicTests.java'),
  ]);
  expect(await screen.findByRole('status')).toHaveTextContent('Dodano 2');
  // The packages made folders in the project's tree (the path above the code names them too).
  const tree = within(
    screen.getByRole('navigation', { name: 'Pliki projektu' }),
  );
  expect(tree.getByText('src')).toBeVisible();
  expect(tree.getByText('tests')).toBeVisible();
  expect(
    screen.getByRole('textbox', { name: 'src/demo/Solution.java' }),
  ).toHaveTextContent('class Solution {}');
  const updatedSolution =
    'package demo;\npublic class Solution { public static int solve(int x) { return x; } }';
  await user.upload(
    screen.getByLabelText('Pliki Java do importu'),
    new File([updatedSolution], 'Solution.java'),
  );
  await screen.findByText('Zaktualizowano 1');
  expect(
    screen.getByRole('textbox', { name: 'src/demo/Solution.java' }),
  ).toHaveTextContent('public class Solution');
  await user.click(screen.getByRole('button', { name: /PublicTests\.java/ }));
  expect(
    screen.getByRole('textbox', { name: 'tests/demo/PublicTests.java' }),
  ).toHaveTextContent('class PublicTests');
  // The role of imported files waits behind „Ustaw ręcznie” (class names usually say it).
  expect(
    screen.queryByLabelText('Rola importowanych plików'),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Ustaw ręcznie' }));
  await user.selectOptions(
    screen.getByLabelText('Rola importowanych plików'),
    'READ_ONLY',
  );
  const helper = 'package demo.util;\n\npublic class Helpers {}\n';
  // With files, the project itself takes dropped files.
  const dropZone = screen.getByRole('group', { name: 'Projekt zadania' });
  const drag = {
    types: ['Files'],
    files: [new File([helper], 'Helpers.java')],
  };
  fireEvent.dragEnter(dropZone, { dataTransfer: drag });
  expect(screen.getByText('Upuść pliki tutaj')).toBeVisible();
  fireEvent.drop(dropZone, { dataTransfer: drag });
  expect(await screen.findByText('Dodano 1')).toBeVisible();
  expect(screen.queryByText('Upuść pliki tutaj')).not.toBeInTheDocument();
  // The open file's role: over the code, said in the tree too, chosen from four.
  const role = (name: string) =>
    screen.getByRole('button', { name: 'Rola pliku: ' + name });
  expect(tree.getByRole('button', { name: /Helpers\.java/ })).toHaveTextContent(
    'odczyt',
  );
  await user.click(role('Tylko do odczytu'));
  await user.click(screen.getByRole('menuitemradio', { name: 'Do edycji' }));
  expect(tree.getByRole('button', { name: /Helpers\.java/ })).toHaveTextContent(
    'do edycji',
  );
  await user.click(role('Do edycji'));
  await user.click(
    screen.getByRole('menuitemradio', { name: 'Tylko do odczytu' }),
  );
  expect(role('Tylko do odczytu')).toBeVisible();
  expect(
    screen.getByRole('textbox', { name: 'src/demo/util/Helpers.java' }),
  ).toHaveValue(helper);
  // The tests found in the imported files, on the step about them.
  await openStep(user, 'Testy i ranking');
  expect(screen.getByText('demo.PublicTests · 1 przypadek')).toBeVisible();

  await openStep(user, 'Sesja');
  await user.type(screen.getByLabelText('Nazwa lobby'), 'Demo');
  await openStep(user, 'Treść zadania');
  await user.type(screen.getByLabelText('Tytuł'), 'Java');
  await user.type(
    screen.getByRole('textbox', { name: 'Opis' }),
    'Zadanie testowe',
  );
  // The method in the imported code filled the signature by itself.
  expect(
    within(screen.getByRole('region', { name: 'Metoda' })).getByText('solve'),
  ).toBeVisible();
  await user.type(
    screen.getByRole('textbox', { name: 'Opis parametru x' }),
    'Wartość.',
  );
  // An empty task has one empty example to start with: one input per parameter, named like it.
  await user.type(
    screen.getByRole('textbox', { name: 'Wejście przykładu 1: x' }),
    'abc',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Wynik przykładu 1' }),
    '1',
  );
  await user.click(screen.getByRole('button', { name: 'Dodaj ograniczenie' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Ograniczenie 1' }),
    'Niepusty tekst.',
  );
  expect(
    screen.queryByRole('complementary', { name: 'Podgląd uczestnika' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'Podgląd uczestnika' }));
  const preview = within(
    screen.getByRole('complementary', { name: 'Podgląd uczestnika' }),
  );
  // As a coding site's problem page: the method with each parameter and what it means
  // under it, then each example as a short block, then the constraints.
  const method = within(
    preview
      .getByRole('heading', { name: 'Metoda do uzupełnienia' })
      .closest('section')!,
  );
  expect(method.getByText('Wartość.')).toBeVisible();
  expect(preview.queryByRole('table')).not.toBeInTheDocument();
  const example = within(
    preview.getByRole('heading', { name: 'Przykład 1' }).closest('section')!,
  );
  expect(example.getByText('Wejście').closest('dl')).toHaveTextContent(
    'Wejściex = abcWynik1',
  );
  expect(preview.getByText('Niepusty tekst.')).toBeVisible();
  // Nothing to write in there: the code is only to read.
  for (const field of preview.getAllByRole('textbox'))
    expect(field).toHaveAttribute('readonly');
  await openStep(user, 'Przegląd');
  await user.click(screen.getByRole('button', { name: 'Utwórz lobby' }));

  expect(fetch.mock.calls[0][0]).toBe('/api/tasks');
  const task = JSON.parse(fetch.mock.calls[0][1].body);
  expect(task.description).toBe(
    'Zadanie testowe\n\n## Metoda\n`int solve(int x)`\n\n## Parametry\n- `x` (int): Wartość.\n\n## Zwraca\n- `int`\n\n## Przykłady\n### Przykład 1\n#### Wejście\n    abc\n#### Wynik\n    1\n\n## Ograniczenia\n- Niepusty tekst.',
  );
  expect(task.languages[0]).toEqual({
    language: 'JAVA',
    files: [
      {
        path: 'src/demo/Solution.java',
        type: 'EDITABLE',
        content: updatedSolution,
      },
      {
        path: 'tests/demo/PublicTests.java',
        type: 'VISIBLE_TEST',
        content: tests,
      },
      {
        path: 'src/demo/util/Helpers.java',
        type: 'READ_ONLY',
        content: helper,
      },
    ],
    javaPublicTests: {
      mainClass: 'demo.PublicTests',
      testIds: ['public-1'],
      method: {
        className: 'demo.Solution',
        methodName: 'solve',
        parameterTypes: ['int'],
        returnType: 'int',
      },
    },
    // No reference was filled in, so none is saved.
    javaReferences: [],
  });
});

it('does not make a second task or lobby when the answer about the first was lost', async () => {
  let task: Record<string, unknown> | undefined;
  const lobbies: { id: number; name: string }[] = [{ id: 11, name: 'Grupa 3' }];
  const made: string[] = [];
  let lose = true;
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const sent = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (init?.method === 'POST') {
      made.push(path);
      if (path === '/api/tasks') task = { id: 8, ...sent };
      else lobbies.push({ id: 17, name: sent.name });
      // Done, but the line breaks before the answer; for the task and then for the lobby.
      if (lose) throw new TypeError('Failed to fetch');
      return json({ id: path === '/api/tasks' ? 8 : 17 }, 201);
    }
    if (path === '/api/lobbies')
      return json(
        lobbies.map((lobby) => ({
          ...lobby,
          status: 'WAITING',
          role: 'HOST',
          resultsPublished: false,
        })),
      );
    if (path.startsWith('/api/tasks/mine'))
      return json({
        content: task
          ? [{ id: 8, title: task.title, languages: ['JAVA'] }]
          : [],
        page: { totalPages: task ? 1 : 0 },
      });
    if (path === '/api/tasks/8/edit') return json(task);
    if (path === '/api/lobbies/17') return json({ ...waiting, role: 'HOST' });
    return json({ code: 'NOT_FOUND' }, 404);
  });
  setup('/lobbies/new');
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nazwa lobby'), 'Grupa 3');
  await openStep(user, 'Przegląd');
  const create = () =>
    user.click(screen.getByRole('button', { name: 'Utwórz lobby' }));
  await create();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Nie można połączyć się z serwerem',
  );
  // The task is there: only the lobby is asked for, and its answer is lost as well.
  await create();
  await waitFor(() => expect(made).toEqual(['/api/tasks', '/api/lobbies']));
  expect(await screen.findByRole('alert')).toBeVisible();
  lose = false;
  await create();
  expect(
    await screen.findByRole('heading', { level: 1, name: waiting.name }),
  ).toBeVisible();
  expect(made).toEqual(['/api/tasks', '/api/lobbies']);
}, 15_000);

it('creates an isolated example with a shared Java method and both test suites', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json({ id: 8 }, 201))
    .mockResolvedValueOnce(json({ id: 17 }, 201))
    .mockResolvedValue(json({ ...waiting, role: 'HOST' }));
  stubFormFetch(fetch);
  setup('/lobbies/new');
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nazwa lobby'), 'Ranking Java');
  await user.click(screen.getByRole('radio', { name: '10 osób' }));
  await user.click(screen.getByRole('radio', { name: '45 minut' }));
  await openStep(user, 'Testy i ranking');
  expect(signature('int Solution.countVowels(String)')).toBeVisible();
  expect(
    screen.queryByRole('textbox', { name: 'Identyfikatory testów' }),
  ).not.toBeInTheDocument();
  await openStep(user, 'Przegląd');
  await user.click(screen.getByRole('button', { name: 'Utwórz lobby' }));
  await screen.findByRole('heading', { name: waiting.name });

  const task = JSON.parse(fetch.mock.calls[0][1].body).languages[0];
  expect(task.javaPublicTests).toMatchObject({
    mainClass: 'PublicTests',
    testIds: ['public-1'],
    method: {
      className: 'Solution',
      methodName: 'countVowels',
      parameterTypes: ['String'],
      returnType: 'int',
    },
  });
  expect(task.javaHiddenTests).toMatchObject({
    mainClass: 'HiddenTests',
    testIds: ['hidden-1'],
    method: task.javaPublicTests.method,
  });
  expect(task.files).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        type: 'HIDDEN_TEST',
        path: 'tests/HiddenTests.java',
      }),
    ]),
  );
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toMatchObject({
    name: 'Ranking Java',
    maxParticipants: 10,
    durationMinutes: 45,
  });
  // The next lobby starts from these places, this time and the same kind of task.
  expect(sessionDefaults()).toEqual({
    seats: 10,
    minutes: 45,
    source: 'new',
    start: 'example',
  });
});

it('builds a hidden-only suite from imported source with a matrix and a map', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json({ id: 8 }, 201))
    .mockResolvedValueOnce(json({ id: 17 }, 201))
    .mockResolvedValue(json({ ...waiting, role: 'HOST' }));
  stubFormFetch(fetch);
  setup('/lobbies/new');

  const user = userEvent.setup();
  await openStep(user, 'Zadanie');
  await user.click(screen.getByRole('radio', { name: 'Puste zadanie' }));
  await openStep(user, 'Pliki projektu');
  await user.upload(screen.getByLabelText('Pliki Java do importu'), [
    new File(
      [
        'package demo; import java.util.HashMap; public class Solution {' +
          ' public static HashMap<String, int[]> group(int[][] matrix) { return null; } }',
      ],
      'Solution.java',
    ),
    new File(
      [
        'package demo; import codelobby.testing.Cases; public class HiddenTests {' +
          ' public static void main(String[] args) throws Exception { try (var cases = new Cases()) {' +
          ' cases.equalOne("hidden-matrix", null, new int[][] {{1, 2}}); } } }',
      ],
      'HiddenTests.java',
    ),
  ]);
  await screen.findByText('Dodano 2');
  await openStep(user, 'Testy i ranking');
  expect(
    await screen.findByText(
      (_, element) =>
        !!element?.matches('.method-signature') &&
        element.textContent === 'HashMap demo.Solution.group(int[][])',
    ),
  ).toBeVisible();

  await openStep(user, 'Sesja');
  await user.type(screen.getByLabelText('Nazwa lobby'), 'Java kolekcje');
  await openStep(user, 'Treść zadania');
  await user.type(screen.getByLabelText('Tytuł'), 'Grupowanie');
  await user.type(
    screen.getByRole('textbox', { name: 'Opis' }),
    'Przypisz wiersze do grup.',
  );
  await openStep(user, 'Przegląd');
  await user.click(screen.getByRole('button', { name: 'Utwórz lobby' }));
  await screen.findByRole('heading', { name: waiting.name });

  const language = JSON.parse(fetch.mock.calls[0][1].body).languages[0];
  expect(language.javaPublicTests).toBeUndefined();
  expect(language.javaHiddenTests).toEqual({
    mainClass: 'demo.HiddenTests',
    testIds: ['hidden-matrix'],
    method: {
      className: 'demo.Solution',
      methodName: 'group',
      parameterTypes: ['int[][]'],
      returnType: 'HashMap',
    },
  });
});

it('keeps the ranking visible and retryable when the first request fails', async () => {
  let attempts = 0;
  const fetch = vi.fn(async (path: string) => {
    if (path === '/api/lobbies/17') {
      return json({ ...waiting, role: 'HOST', speedRankingAvailable: true });
    }
    if (path === '/api/lobbies/17/speed-rankings') {
      attempts++;
      if (attempts === 1)
        return json({ code: 'RANKING_RUNNER_UNAVAILABLE' }, 503);
      return json([
        {
          taskId: 8,
          taskVersionId: 'v1',
          title: 'Samogłoski',
          status: 'UNCONFIGURED',
          editableFiles: ['src/Solution.java'],
          rounds: 0,
          discardedRounds: 0,
          minimumRatio: null,
          reason: null,
          entries: [],
        },
      ]);
    }
    throw new Error('Unexpected request');
  });
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Spróbuj ponownie' }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Samogłoski' }),
  ).toBeVisible();
  // The task brought no references: they are written right there on request, as in the task form,
  // and saved once the anchor is filled.
  await user.click(screen.getByRole('button', { name: 'Dodaj wzorce' }));
  expect(
    await screen.findByRole('region', { name: 'Wzorce do rankingu szybkości' }),
  ).toBeVisible();
  expect(screen.getByText(/^Wystarczy punkt odniesienia/)).toBeVisible();
  expect(
    screen
      .getAllByRole('button', { name: /^Wzorzec \d/ })
      .map((row) => row.getAttribute('aria-label')),
  ).toEqual([
    'Wzorzec 1 · Wolne, pusty',
    'Wzorzec 2 · Średnie, punkt odniesienia, pusty',
    'Wzorzec 3 · Szybkie, pusty',
  ]);
  // The task's own places: none added, removed or renamed here.
  expect(
    screen.queryByRole('button', { name: /Dodaj wzorzec/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: /^Usuń wzorzec/ }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Zapisz wzorce' })).toBeDisabled();
  expect(
    screen.getByText('Uzupełnij „Średnie”, który jest punktem odniesienia.'),
  ).toBeVisible();
});

it('warns once before a start that would lose references not saved yet', async () => {
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/lobbies/17')
      return json({
        ...waiting,
        role: 'HOST',
        speedRankingAvailable: true,
        members: [
          ...waiting.members,
          { userId: 2, role: 'PARTICIPANT', displayName: 'Ada' },
        ],
      });
    if (path === '/api/lobbies/17/speed-rankings')
      return json([
        {
          taskId: 8,
          taskVersionId: 'v1',
          title: 'Samogłoski',
          status: 'UNCONFIGURED',
          editableFiles: ['src/Solution.java'],
          rounds: 0,
          discardedRounds: 0,
          minimumRatio: null,
          reason: null,
          entries: [],
        },
      ]);
    if (init?.method === 'POST') return json({ code: 'NETWORK_ERROR' }, 503);
    return json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Dodaj wzorce' }));
  await user.click(
    await screen.findByRole('button', { name: /^Wzorzec 2 · Średnie/ }),
  );
  fireEvent.change(
    await screen.findByRole('textbox', { name: /Solution\.java/ }),
    {
      target: { value: 'class Solution { int written; }' },
    },
  );
  // Nothing has a ranking yet, so none is called ready.
  expect(screen.queryByText(/ranking.*gotowy/i)).toBeNull();

  const started = () =>
    fetch.mock.calls.filter(([path]) => String(path).endsWith('/start'));
  const start = screen.getByRole('button', { name: /Rozpocznij sesję/ });
  await user.click(start);
  expect(await screen.findByText('Masz niezapisane wzorce')).toBeVisible();
  expect(started()).toHaveLength(0);

  await user.click(start);
  await waitFor(() => expect(started()).toHaveLength(1));
  // Refused: the button that was pressed has the keyboard back.
  await waitFor(() => expect(start).toBeEnabled());
  expect(start).toHaveFocus();
});

it('says each thing that a start would lose, and what can still be done about it', async () => {
  const task = {
    taskId: 8,
    taskVersionId: 'v1',
    title: 'Samogłoski',
    status: 'UNCONFIGURED',
    editableFiles: ['src/Solution.java'],
    rounds: 0,
    discardedRounds: 0,
    minimumRatio: null,
    reason: null,
    entries: [],
  };
  const files = [{ path: 'src/Solution.java', content: 'class Solution {}' }];
  const prepared = {
    ...task,
    taskId: 9,
    title: 'Wyszukiwanie',
    editor: {
      project: [{ ...files[0], type: 'EDITABLE' }],
      savedReferences: { MEDIUM: files, SLOW: files },
    },
  };
  let refuse = () => {};
  const fetch = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/lobbies/17')
      return json({
        ...waiting,
        role: 'HOST',
        speedRankingAvailable: true,
        members: [
          ...waiting.members,
          { userId: 2, role: 'PARTICIPANT', displayName: 'Ada' },
        ],
      });
    if (path === '/api/lobbies/17/speed-rankings')
      return json([task, prepared]);
    if (path === '/api/lobbies/17/speed-rankings/9/prepare') {
      await new Promise<void>((go) => {
        refuse = go;
      });
      return json({ code: 'RANKING_REFERENCE_REJECTED' }, 422);
    }
    if (init?.method === 'POST') return json({ code: 'NETWORK_ERROR' }, 503);
    return json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Dodaj wzorce' }));
  await user.click(
    (
      await screen.findAllByRole('button', { name: /^Wzorzec 2 · Średnie/ })
    )[0]!,
  );
  fireEvent.change(
    (await screen.findAllByRole('textbox', { name: /Solution\.java/ }))[0]!,
    { target: { value: 'class Solution { int written; }' } },
  );
  await user.click(screen.getByRole('button', { name: /Rozpocznij sesję/ }));
  expect(await screen.findByText('Masz niezapisane wzorce')).toBeVisible();

  // The other task's reference fails meanwhile: that is read too, before the next click.
  refuse();
  expect(
    await screen.findByText('Ranking zadania „Wyszukiwanie” nie jest gotowy'),
  ).toBeVisible();
  // The card of the rankings says the same of it, and promises nothing.
  expect(
    screen.getByText(/^Wzorce z zadania nie nadają się do pomiaru/),
  ).toBeVisible();
  expect(
    screen.queryByText(/Ranking przygotuje się sam/),
  ).not.toBeInTheDocument();
  expect(screen.getByText('Masz niezapisane wzorce')).toBeVisible();
  // The lobby has its own copy of the task: loading the page again changes nothing.
  expect(screen.getByText(/utwórz nowe lobby/)).toBeVisible();
  expect(screen.queryByText(/Odśwież stronę/)).toBeNull();
});

it('folds the references a task brought and asks only for missing ones', async () => {
  const project = [
    {
      path: 'src/Solution.java',
      type: 'EDITABLE',
      content: 'class Solution {}',
    },
  ];
  const reference = (body: string) => [
    { path: 'src/Solution.java', content: `class Solution { ${body} }` },
  ];
  const ranking = (
    taskId: number,
    title: string,
    savedReferences: Record<string, unknown>,
  ) => ({
    taskId,
    taskVersionId: `v${taskId}`,
    title,
    status: 'UNCONFIGURED',
    editableFiles: ['src/Solution.java'],
    rounds: 0,
    discardedRounds: 0,
    minimumRatio: null,
    reason: null,
    entries: [],
    slots: [
      { key: 'R1', label: 'Słaby', anchor: false },
      { key: 'R2', label: 'Dobry', anchor: true },
    ],
    editor: { project, savedReferences },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/lobbies/17') {
        return json({ ...waiting, role: 'HOST', speedRankingAvailable: true });
      }
      if (path === '/api/lobbies/17/speed-rankings') {
        return json([
          ranking(8, 'Z wzorcami', {
            R1: reference('int slow;'),
            R2: reference('int good;'),
          }),
          ranking(9, 'Bez wzorców', {}),
        ]);
      }
      throw new Error('Unexpected request');
    }),
  );
  setup('/lobbies/17');
  expect(await screen.findByText('Gotowe: 2 wzorce z zadania.')).toBeVisible();
  expect(
    screen.getByText('Zadanie nie ma wzorców, więc ranking je pominie.'),
  ).toBeVisible();
  // Optional, so not empty rows to fill in: they open on request.
  expect(
    screen.queryByRole('region', { name: 'Wzorce do rankingu szybkości' }),
  ).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Dodaj wzorce' }));
  // References belong to the task: only the task without them offers to write some.
  expect(
    await screen.findAllByRole('region', {
      name: 'Wzorce do rankingu szybkości',
    }),
  ).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: 'Zapisz wzorce' })).toHaveLength(
    1,
  );
});

it('shows the host the join code as tiles and copies the code or the link', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      path === '/api/lobbies/17'
        ? json({ ...waiting, role: 'HOST' })
        : json({ code: 'NOT_FOUND' }, 404),
    ),
  );
  setup('/lobbies/17');
  const user = userEvent.setup();
  // Read letter by letter by a screen reader; the tiles are for the eyes.
  expect(await screen.findByText('A B C D 1 2 3 4')).toBeInTheDocument();
  expect(
    document.querySelectorAll('.lobby-invite .lobby-code-tile'),
  ).toHaveLength(8);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Skopiuj kod' }));
  expect(await navigator.clipboard.readText()).toBe('ABCD1234');
  // Said on the button itself for a moment, and heard by a reader.
  expect(screen.getByRole('button', { name: 'Skopiowano' })).toBeVisible();
  expect(await screen.findByText('Kod skopiowany.')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Skopiuj link' }));
  expect(await navigator.clipboard.readText()).toBe(
    `${window.location.origin}/lobbies/join?code=ABCD1234`,
  );
});

it('opens a participant’s own code with its public tests, of the hidden ones only how many', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path === '/api/lobbies/17') {
        return json({
          ...waiting,
          status: 'FINISHED',
          role: 'PARTICIPANT',
          resultsPublished: true,
          tasks: [{ ...waiting.tasks[0], submitted: true, ownSubmissionId: 4 }],
        });
      }
      if (path === '/api/lobbies/17/submissions/4/grading') {
        return json({
          state: 'FINISHED',
          result: {
            status: 'WRONG_ANSWER',
            publicTests: { passed: 1, total: 1 },
            hiddenTests: { passed: 0, total: 2 },
            tests: [{ testId: 'pierwszy', hidden: false, status: 'ACCEPTED' }],
          },
        });
      }
      if (path === '/api/lobbies/17/submissions')
        return json([
          {
            id: 4,
            userId: 7,
            taskId: 5,
            title: 'Policz litery',
            submittedAt: '2026-01-01T10:00:00Z',
          },
        ]);
      if (path === '/api/lobbies/17/submissions/4/review')
        return json({
          files: [{ path: 'src/Solution.java', content: 'class Solution {}' }],
          publicEvaluation: null,
          hasPublicTests: true,
          title: 'Policz litery',
          description: 'Policz.',
          taskFiles: [],
          publicTestIds: ['pierwszy'],
        });
      if (path === '/api/lobbies/17/speed-rankings') return json([]);
      throw new Error('Unexpected request ' + path);
    }),
  );
  setup('/lobbies/17');
  const row = await screen.findByRole('link', { name: /Zobacz kod/ });
  expect(await within(row).findByText('Błędna odpowiedź')).toBeVisible();
  await userEvent.click(row);

  const hidden = await screen.findByRole('region', { name: 'Testy ukryte' });
  expect(hidden).toHaveTextContent('0 z 2');
  expect(hidden).toHaveTextContent('Niezaliczone: 2');
  expect(
    within(screen.getByRole('region', { name: 'Testy publiczne' })).getByText(
      'pierwszy',
    ),
  ).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Twoje rozwiązanie' }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: /Wróć do lobby/ })).toBeVisible();
  // Nothing here is the host's: no other people's solutions, no grading again.
  expect(
    screen.queryByRole('navigation', { name: /Inne rozwiązania/ }),
  ).toBeNull();
  expect(screen.queryByRole('button', { name: 'Ponów ocenę' })).toBeNull();
});

it('groups the account list by where each session stands, ended ones on request', async () => {
  const summary = (id: number, status: string, role = 'HOST') => ({
    id,
    name: 'Sesja ' + id,
    status,
    role,
    resultsPublished: id === 20,
  });
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        json([
          summary(30, 'WAITING', 'PARTICIPANT'),
          summary(29, 'ACTIVE'),
          ...[20, 19, 18, 17, 16, 15, 14].map((id) =>
            summary(id, id === 14 ? 'CLOSED' : 'FINISHED'),
          ),
        ]),
      ),
  );
  setup('/lobbies');

  // On now first, then waiting, then over: each group with its heading and count.
  await screen.findByRole('heading', { name: /Trwają teraz/ });
  expect(
    screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent),
  ).toEqual(['Trwają teraz1', 'Czekają na start1', 'Zakończone7']);
  const waiting = within(
    screen.getByRole('region', { name: /Czekają na start/ }),
  );
  expect(waiting.getByRole('link')).toHaveAccessibleName(
    /Sesja 30.*Uczestniczysz.*Otwórz lobby/,
  );
  const over = within(screen.getByRole('region', { name: /Zakończone/ }));
  expect(over.getAllByRole('link')[0]).toHaveAccessibleName(
    /Wyniki udostępnione/,
  );

  // Five ended at first, the rest on request.
  expect(over.getAllByRole('link')).toHaveLength(5);
  await userEvent.click(
    over.getByRole('button', { name: 'Pokaż wszystkie zakończone (7)' }),
  );
  expect(over.getAllByRole('link')).toHaveLength(7);
  expect(over.getAllByRole('link')[6]).toHaveAccessibleName(
    /lobby zamknięte.*Podsumowanie/,
  );
  expect(over.queryByRole('button')).not.toBeInTheDocument();
});

it('tells the sessions on the account list apart: when each one was and how many people came', async () => {
  const lobby = (id: number, status: string, more: object) => ({
    ...waiting,
    id,
    name: 'Kolokwium',
    role: 'HOST',
    status,
    ...more,
  });
  const endsAt = new Date(Date.now() + 15 * 60_000 - 1000);
  const lobbies = [
    lobby(931, 'ACTIVE', { memberCount: 14, endsAt: endsAt.toISOString() }),
    lobby(932, 'WAITING', { memberCount: 1 }),
    lobby(933, 'FINISHED', {
      memberCount: 3,
      startedAt: new Date(2026, 11, 21, 4, 5).toISOString(),
      endsAt: new Date(2026, 11, 21, 4, 35).toISOString(),
    }),
    lobby(934, 'FINISHED', { memberCount: 2 }),
  ];
  const fetch = vi.fn(async (path: string) => {
    if (path === '/api/lobbies')
      return json(
        lobbies.map(({ id, name, status }) => ({
          id,
          name,
          status,
          role: 'HOST',
          resultsPublished: false,
        })),
      );
    const found = lobbies.find(({ id }) => path === '/api/lobbies/' + id);
    // One of them cannot be read: its row does without those words.
    return found && found.id !== 934
      ? json(found)
      : json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies');

  await screen.findByRole('heading', { name: /Trwają teraz/ });
  const rows = (name: RegExp) =>
    within(screen.getByRole('region', { name })).getAllByRole('link');
  const clock = endsAt.toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  });
  await waitFor(() =>
    expect(rows(/Trwają teraz/)[0]).toHaveAccessibleName(
      new RegExp(
        `Prowadzisz,\\s*koniec o ${clock},\\s*13 osób, jeszcze nikt nie oddał`,
      ),
    ),
  );
  expect(rows(/Czekają na start/)[0]).toHaveAccessibleName(
    /Prowadzisz,\s*jeszcze nikogo,\s*30 min.*Otwórz lobby/,
  );
  const [read, unread] = rows(/Zakończone/);
  // The day stands on the row's mark; a reader hears it with the rest.
  expect(read).toHaveAccessibleName(
    /Prowadzisz,\s*(poniedziałek|wczoraj|dziś), 04:05,\s*2 osoby,\s*21 grudnia 2026/,
  );
  expect(within(read!).getByText('21')).toBeVisible();
  expect(unread).toHaveAccessibleName(
    /^Kolokwium\s*Prowadzisz\s*Podsumowanie$/,
  );
});

/** The account list with these lobbies, each answered for by `more` (its results too). */
function accountList(lobbies: Record<string, unknown>[], more = {}) {
  const answers: Record<string, unknown> = more;
  const fetch = vi.fn(async (path: string) => {
    if (path === '/api/lobbies')
      return json(
        lobbies.map(({ id, name, status, role, resultsPublished }) => ({
          id,
          name,
          status,
          role,
          resultsPublished,
        })),
      );
    const found =
      answers[path] ??
      lobbies.find(({ id }) => path === `/api/lobbies/${String(id)}`);
    return found ? json(found) : json({ code: 'NOT_FOUND' }, 404);
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const accountLobby = (id: number, status: string, more: object = {}) => ({
  ...waiting,
  id,
  name: 'Laboratorium ' + id,
  role: 'HOST',
  status,
  resultsPublished: false,
  ...more,
});

it('tells on the account list what is to be done with a session, or how it went', async () => {
  const people = [2, 3, 4].map((userId) => ({ userId, role: 'PARTICIPANT' }));
  const progress = (...handedIn: number[]) =>
    people.map(({ userId }) => ({
      userId,
      emailId: 'u' + userId,
      tasks: { 8: handedIn.includes(userId) ? 'SUBMITTED' : 'OPENED' },
    }));
  const own = {
    role: 'PARTICIPANT',
    tasks: [{ ...waiting.tasks[0], submitted: true, ownSubmissionId: 4 }],
  };
  const many = { memberCount: 4, members: people };
  accountList(
    [
      accountLobby(946, 'ACTIVE', {
        ...many,
        endsAt: new Date(Date.now() + 9e5).toISOString(),
        participantProgress: progress(2, 3),
      }),
      accountLobby(945, 'FINISHED', {
        ...many,
        participantProgress: progress(2),
      }),
      accountLobby(944, 'FINISHED', {
        ...many,
        participantProgress: progress(2),
        evaluationRequested: true,
      }),
      accountLobby(943, 'FINISHED', {
        ...many,
        participantProgress: progress(),
      }),
      accountLobby(942, 'FINISHED', own),
      accountLobby(941, 'FINISHED', { ...own, resultsPublished: true }),
    ],
    {
      '/api/lobbies/941/submissions/4/grading': {
        state: 'FINISHED',
        result: {
          status: 'WRONG_ANSWER',
          publicTests: { passed: 2, total: 2 },
          hiddenTests: { passed: 5, total: 6 },
        },
      },
      '/api/lobbies/941/speed-rankings': [],
    },
  );
  setup('/lobbies');

  for (const [id, state] of [
    [946, /oddały 2 z 3 osób.*Przejdź do sesji/],
    [945, /Uruchom testy/],
    [944, /Udostępnij wyniki/],
    [943, /Nikt nic nie oddał/],
    [942, /Czeka na wyniki/],
    [941, /7 z 8 testów/],
  ] as const)
    await waitFor(() =>
      expect(
        screen.getByRole('link', { name: new RegExp('Laboratorium ' + id) }),
      ).toHaveAccessibleName(state),
    );
  // One subject, one color.
  expect(
    new Set(
      Array.from(document.querySelectorAll('.lobby-row-mark'), (mark) =>
        mark.getAttribute('data-tone'),
      ),
    ).size,
  ).toBe(1);
});

it('copies the code of a waiting session from the account list, without opening it', async () => {
  accountList([
    accountLobby(952, 'WAITING', { joinCode: 'QSD6JP9C' }),
    accountLobby(951, 'WAITING', { role: 'PARTICIPANT', joinCode: 'A5DHMWXV' }),
  ]);
  setup('/lobbies');
  const user = userEvent.setup();
  const copy = vi.spyOn(navigator.clipboard, 'writeText');

  const code = await screen.findByRole('button', { name: /Skopiuj kod Q S D/ });
  // Only of the session one hosts; and never inside the row's own link.
  expect(screen.getAllByRole('button', { name: /Skopiuj kod/ })).toHaveLength(
    1,
  );
  expect(code.closest('a')).toBeNull();
  await user.click(code);
  expect(copy).toHaveBeenCalledWith('QSD6JP9C');
  expect(await screen.findByText('Kod skopiowany.')).toBeInTheDocument();
  // Said on the button itself, whose name stays what it does.
  expect(code).toHaveAttribute('data-state', 'done');
  expect(code).toHaveAccessibleName(/^Skopiuj kod/);
  expect(screen.getByRole('heading', { name: /Czekają/ })).toBeVisible();
});

it('copies the code from the account list also where the clipboard is refused', async () => {
  accountList([accountLobby(955, 'WAITING', { joinCode: 'QSD6JP9C' })]);
  setup('/lobbies');
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
    new DOMException('refused', 'NotAllowedError'),
  );
  let copied = '';
  const selected = () => {
    copied = (document.activeElement as HTMLTextAreaElement).value;
    return true;
  };
  Object.assign(document, { execCommand: selected });
  try {
    const code = await screen.findByRole('button', { name: /Skopiuj kod/ });
    await user.click(code);
    expect(await screen.findByText('Kod skopiowany.')).toBeInTheDocument();
    expect(copied).toBe('QSD6JP9C');
    expect(code).toHaveFocus();
  } finally {
    Reflect.deleteProperty(document, 'execCommand');
  }
});

it('notices by itself on the account list that a session has begun', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    const list = [
      accountLobby(961, 'WAITING', { role: 'PARTICIPANT' }),
    ] as Record<string, unknown>[];
    accountList(list);
    setup('/lobbies');
    await screen.findByRole('heading', { name: /Czekają na start/ });

    list[0] = {
      ...list[0]!,
      status: 'ACTIVE',
      endsAt: new Date(Date.now() + 9e5).toISOString(),
    };
    await vi.advanceTimersByTimeAsync(11_000);
    expect(
      await screen.findByRole('heading', { name: /Trwają teraz/ }),
    ).toBeVisible();
    expect(
      screen.getByText('Sesja „Laboratorium 961” właśnie się zaczęła.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Czekają na start/ }),
    ).not.toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});

it('does not start a session nobody has joined', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      path === '/api/lobbies/17'
        ? json({ ...waiting, role: 'HOST' })
        : json({ code: 'NOT_FOUND' }, 404),
    ),
  );
  setup('/lobbies/17');
  expect(
    await screen.findByRole('button', { name: 'Rozpocznij sesję' }),
  ).toBeDisabled();
});

it('tells one who is not in a lobby, and one whose lobby is gone, what to do', async () => {
  for (const [code, status, title, way] of [
    ['LOBBY_ACCESS_DENIED', 403, 'Nie jesteś w tym lobby', 'Dołącz kodem'],
    ['LOBBY_NOT_FOUND', 404, 'Nie ma takiego lobby', 'Moje lobby'],
  ] as const) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({ code }, status)),
    );
    setup('/lobbies/17');
    expect(
      await screen.findByRole('heading', { level: 1, name: title }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: way })).toBeVisible();
    cleanup();
  }
});

it('opens a lobby with what is happening now: the time left, or what comes next', async () => {
  const endsAt = new Date(Date.now() + 25 * 60_000 - 1000).toISOString();
  const fetch = vi
    .fn()
    .mockResolvedValue(
      json({ ...waiting, status: 'ACTIVE', role: 'PARTICIPANT', endsAt }),
    );
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');

  // The lobby's name as the page's title, where it stands and its facts in one line under it.
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Java' }),
  ).toBeVisible();
  expect(screen.getByText('Uczestniczysz')).toBeVisible();
  const now = within(screen.getByRole('region', { name: 'Sesja' }));
  expect(now.getByText('Zostało 25 min')).toBeVisible();
  // No way to end it for a participant; the task opens the editor, said in words.
  expect(
    now.queryByRole('button', { name: 'Zakończ sesję' }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: /Policz samogłoski.*Otwórz edytor/ }),
  ).toHaveAttribute('href', '/lobbies/17/tasks/8');
  expect(screen.getByRole('link', { name: /Moje lobby/ })).toHaveAttribute(
    'href',
    '/lobbies',
  );
});

it('shows its host the people coming in before the start, and who is still to come', async () => {
  const people = [
    { userId: 1, role: 'HOST', displayName: 'Anna Kowalska' },
    { userId: 2, role: 'PARTICIPANT', displayName: 'Jan Nowak' },
    { userId: 3, role: 'PARTICIPANT' },
  ];
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      json({ ...waiting, role: 'HOST', maxParticipants: 10, members: people }),
    )
    .mockResolvedValue(json({ code: 'NOT_FOUND' }, 404));
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');

  const stage = within(
    await screen.findByRole('region', { name: 'Zaproszenie' }),
  );
  expect(stage.getByText('2 z 9 miejsc')).toBeVisible();
  // The line under the name counts the same people: without the host.
  expect(screen.getByText('2/9 osób')).toBeVisible();
  expect(stage.getAllByRole('listitem')[1]).toHaveAttribute(
    'title',
    'Jan Nowak',
  );
  expect(
    stage.getAllByRole('listitem').map((person) => person.textContent),
  ).toEqual(['?Uczestnik #3', 'JNJan Nowak']);
  // One filled action on the stage.
  expect(stage.getByRole('button', { name: /Rozpocznij sesję/ })).toBeVisible();
  // Before the start the people are on the stage, not in a progress table.
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('tells its host when nobody has come in yet', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(json({ ...waiting, role: 'HOST' }))
      .mockResolvedValue(json({ code: 'NOT_FOUND' }, 404)),
  );
  setup('/lobbies/17');

  expect(await screen.findByText('Czekamy na pierwsze osoby')).toBeVisible();
  // And what starting now would mean.
  expect(
    screen.getByText('Zaczniesz, gdy dołączy pierwsza osoba.'),
  ).toBeVisible();
});

it('shows the host how far everyone is and ends the session only after a second, specific click', async () => {
  const endsAt = new Date(Date.now() + 10 * 60_000).toISOString();
  const active = {
    ...waiting,
    role: 'HOST',
    status: 'ACTIVE',
    endsAt,
    maxParticipants: 5,
    members: [
      { userId: 1, role: 'HOST' },
      { userId: 2, role: 'PARTICIPANT', displayName: 'Ada' },
      { userId: 3, role: 'PARTICIPANT', displayName: 'Bolek' },
      { userId: 4, role: 'PARTICIPANT', displayName: 'Cela' },
    ],
    participantProgress: [
      { userId: 2, emailId: 'ada', tasks: { 8: 'SUBMITTED' } },
      { userId: 3, emailId: 'bolek', tasks: { 8: 'OPENED' } },
      { userId: 4, emailId: 'cela', tasks: {} },
    ],
  };
  const fetch = vi.fn(async (path: string, init?: RequestInit) =>
    path === '/api/lobbies/17/finish' && init?.method === 'POST'
      ? json({ ...active, status: 'FINISHED' })
      : path === '/api/lobbies/17'
        ? json(active)
        : json({ code: 'NOT_FOUND' }, 404),
  );
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies/17');
  const user = userEvent.setup();

  const now = within(await screen.findByRole('region', { name: 'Sesja' }));
  expect(now.getByText('Oddane 1')).toBeVisible();
  expect(now.getByText('W trakcie 1')).toBeVisible();
  expect(now.getByText('Nie otwarte 1')).toBeVisible();

  await user.click(now.getByRole('button', { name: /Zakończ sesję/ }));
  // Nothing ends yet: the question says what ending now does.
  expect(
    now.getByText(/Kto nie oddał, odda to, co ma w edytorze/),
  ).toBeVisible();
  expect(
    fetch.mock.calls.some(([path]) => path === '/api/lobbies/17/finish'),
  ).toBe(false);
  // The focus is on the safe answer, which reads the question out, and goes back after it.
  const notYet = now.getByRole('button', { name: 'Jeszcze nie' });
  expect(notYet).toHaveFocus();
  expect(notYet).toHaveAccessibleDescription(/Zakończyć sesję teraz\?/);
  await user.click(notYet);
  expect(now.queryByText(/Kto nie oddał/)).not.toBeInTheDocument();
  expect(now.getByRole('button', { name: /Zakończ sesję/ })).toHaveFocus();

  await user.click(now.getByRole('button', { name: /Zakończ sesję/ }));
  await user.click(now.getByRole('button', { name: 'Zakończ teraz' }));
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      '/api/lobbies/17/finish',
      expect.objectContaining({ method: 'POST' }),
    ),
  );
});

it('tells a participant waiting for the start what will happen', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(json({ ...waiting, role: 'PARTICIPANT' })),
  );
  setup('/lobbies/17');

  const now = within(await screen.findByRole('region', { name: 'Sesja' }));
  expect(now.getByText('Czekasz na start')).toBeVisible();
  expect(now.getByText(/Prowadzący rozpocznie sesję/)).toBeVisible();
  expect(
    screen.queryByRole('button', { name: /Rozpocznij sesję/ }),
  ).not.toBeInTheDocument();
});

it.each([
  [2, 'Na razie nie ma tu nikogo więcej'],
  [3, 'Czekasz z 1 osobą'],
  [14, 'Czekasz z 12 osobami'],
])(
  'tells a participant how many wait with them (%i in the lobby)',
  async (memberCount, words) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        json({
          ...waiting,
          role: 'PARTICIPANT',
          memberCount,
          // The server names nobody else to a participant.
          members: [{ userId: 2, role: 'PARTICIPANT', displayName: 'Ada' }],
        }),
      ),
    );
    setup('/lobbies/17');
    const now = within(await screen.findByRole('region', { name: 'Sesja' }));
    expect(now.getByText(words)).toBeVisible();
  },
);

it('says that a lobby address with something added to it is wrong', async () => {
  vi.stubGlobal('fetch', vi.fn());
  setup('/lobbies/539.');
  expect(await screen.findByText('Nieprawidłowy adres lobby')).toBeVisible();
  expect(screen.queryByRole('navigation', { name: 'Lobby' })).toBeNull();
});

it('opens an existing hosted lobby from the account list', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json([{ ...waiting, role: 'HOST' }]))
    .mockResolvedValue(json({ ...waiting, role: 'HOST' }));
  vi.stubGlobal('fetch', fetch);
  setup('/lobbies');
  await userEvent.click(
    await screen.findByRole('link', { name: /Java.*Prowadzisz.*Otwórz lobby/ }),
  );
  expect(await screen.findByRole('heading', { name: 'Java' })).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Rozpocznij sesję' }),
  ).toBeVisible();
});

it('comes back from a lobby to its row, marked and in view even among the hidden ones', async () => {
  const ended = Array.from({ length: 8 }, (_, index) => ({
    id: 17 + index,
    name: `Sesja ${17 + index}`,
    status: 'FINISHED',
    role: 'PARTICIPANT',
    resultsPublished: false,
  }));
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      path === '/api/lobbies'
        ? json(ended)
        : path === '/api/lobbies/23'
          ? json({
              ...waiting,
              id: 23,
              name: 'Sesja 23',
              status: 'FINISHED',
              role: 'PARTICIPANT',
              evaluationRequested: false,
              resultsPublished: false,
            })
          : json({ code: 'NOT_FOUND' }, 404),
    ),
  );
  const scrolled = vi
    .spyOn(Element.prototype, 'scrollIntoView')
    .mockImplementation(() => undefined);
  setup('/lobbies');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: /Pokaż wszystkie zakończone/ }),
  );
  // Nothing is marked before a lobby was opened.
  expect(document.querySelector('[data-recent]')).toBeNull();
  await user.click(screen.getByRole('link', { name: /Sesja 23/ }));
  await screen.findByRole('heading', { level: 1, name: 'Sesja 23' });

  await user.click(screen.getByRole('link', { name: /Moje lobby/ }));
  // It was the seventh of the ended ones: all of them stay shown.
  const row = await screen.findByRole('link', { name: /Sesja 23/ });
  expect(row).toHaveAttribute('data-recent', 'true');
  expect(document.querySelectorAll('[data-recent]')).toHaveLength(1);
  await waitFor(() => expect(scrolled.mock.contexts).toContain(row));

  // Gone back to later with the browser's own button, the page stays where it is.
  await user.click(row);
  await screen.findByRole('heading', { level: 1, name: 'Sesja 23' });
  scrolled.mockClear();
  await user.click(screen.getByRole('button', { name: /Wstecz/ }));
  await screen.findByRole('link', { name: /Sesja 23/ });
  expect(scrolled).not.toHaveBeenCalled();
});

it('creates a lobby one step at a time: checks each step, Enter goes on', async () => {
  const user = userEvent.setup();
  // No saved task yet (the list of saved tasks asks the server).
  const ordered = vi.fn<
    (path: string, init?: RequestInit) => Promise<Response>
  >(async () => json({ content: [], page: { totalPages: 0 } }));
  stubFormFetch(ordered);
  setup('/lobbies/new');
  const posts = () =>
    ordered.mock.calls.filter(([, init]) => init?.method === 'POST');

  // How many steps there are from the start, none checked yet: a check only after going
  // through a step (not for the steps the example task fills before they are seen).
  const bar = within(
    screen.getByRole('navigation', { name: 'Kroki tworzenia lobby' }),
  );
  expect(
    bar.getAllByRole('button').map((step) => step.getAttribute('aria-label')),
  ).toEqual([
    'Krok 1: Sesja',
    'Krok 2: Zadanie',
    'Krok 3: Pliki projektu',
    'Krok 4: Testy i ranking',
    'Krok 5: Treść zadania',
    'Krok 6: Przegląd',
  ]);
  expect(screen.getByRole('heading', { name: 'Ustaw sesję' })).toBeVisible();

  // Going on without a name: the field itself says what is missing and takes the focus.
  await user.click(screen.getByRole('button', { name: 'Dalej: Zadanie' }));
  const lobbyName = screen.getByLabelText('Nazwa lobby');
  expect(lobbyName).toHaveFocus();
  expect(lobbyName).toBeInvalid();
  expect(lobbyName).toHaveAccessibleDescription('Wpisz nazwę lobby.');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Ustaw sesję' })).toBeVisible();
  // The message goes as soon as the name is there.
  await user.type(lobbyName, 'Laboratorium');
  expect(lobbyName).toBeValid();
  expect(lobbyName).not.toHaveAccessibleDescription('Wpisz nazwę lobby.');

  // A usual size in one click, shown once; any other after „Inna”, in its own field.
  await user.click(screen.getByRole('radio', { name: '10 osób' }));
  expect(screen.getByRole('radio', { name: '10 osób' })).toBeChecked();
  expect(
    screen.queryByRole('textbox', { name: 'Liczba miejsc' }),
  ).not.toBeInTheDocument();
  // Opening it neither moves the focus nor marks the number.
  await user.click(screen.getByRole('radio', { name: 'Inna liczba miejsc' }));
  const seats = screen.getByRole('textbox', { name: 'Liczba miejsc' });
  expect(seats).not.toHaveFocus();
  expect(seats).toHaveValue('10');
  await user.click(screen.getByRole('button', { name: 'Więcej miejsc' }));
  expect(seats).toHaveValue('11');
  await user.type(seats, '{ArrowDown}{ArrowDown}');
  expect(seats).toHaveValue('9');
  await user.clear(seats);
  await user.type(seats, '25{Enter}');
  expect(seats).toHaveFocus();
  expect(seats).toHaveAccessibleDescription('Wpisz liczbę od 2 do 20.');
  await user.clear(seats);
  await user.type(seats, '12{Enter}');
  expect(
    screen.getByRole('heading', { name: 'Nad czym będą pracować uczestnicy?' }),
  ).toHaveFocus();
  expect(
    bar.getByRole('button', { name: 'Krok 1: Sesja (gotowy)' }),
  ).toBeVisible();

  // A saved task: no task to write, so three steps.
  await user.click(
    screen.getByRole('radio', { name: 'Wybierz z moich zadań' }),
  );
  expect(bar.getAllByRole('button')).toHaveLength(3);
  await openStep(user, 'Przegląd');
  expect(screen.getByText('Laboratorium')).toBeVisible();
  // Creating checks every step and opens the first that lacks something.
  await user.click(screen.getByRole('button', { name: 'Utwórz lobby' }));
  expect(screen.getByText('Wybierz co najmniej jedno zadanie.')).toHaveFocus();
  expect(
    screen.getByRole('heading', { name: 'Nad czym będą pracować uczestnicy?' }),
  ).toBeVisible();
  expect(posts()).toHaveLength(0);
});

it('starts a new task from the example or from nothing, and brings back what another start replaced', async () => {
  const user = userEvent.setup();
  const ordered = vi.fn<
    (path: string, init?: RequestInit) => Promise<Response>
  >(async () => json({ content: [], page: { totalPages: 0 } }));
  stubFormFetch(ordered);
  setup('/lobbies/new');
  await openStep(user, 'Zadanie');

  // What the start is, said in words; an untouched example goes without asking.
  expect(
    screen.getByRole('radio', { name: 'Przykładowe zadanie' }),
  ).toBeChecked();
  expect(screen.getByText(/Policz małe samogłoski/)).toBeVisible();
  await user.click(screen.getByRole('radio', { name: 'Puste zadanie' }));
  expect(screen.getByRole('radio', { name: 'Puste zadanie' })).toBeChecked();
  expect(
    screen.getByText('Pliki, testy i treść dodasz w kolejnych krokach.'),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Cofnij' }),
  ).not.toBeInTheDocument();

  // The author's own task replaced by the example: „Cofnij” brings it back.
  await openStep(user, 'Treść zadania');
  await user.type(screen.getByLabelText('Tytuł'), 'Moje zadanie');
  await openStep(user, 'Zadanie');
  await user.click(screen.getByRole('radio', { name: 'Przykładowe zadanie' }));
  expect(
    screen.getByText('Twoje zmiany w zadaniu zastąpiło przykładowe zadanie.'),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Cofnij' }));
  expect(screen.getByRole('radio', { name: 'Puste zadanie' })).toBeChecked();
  await openStep(user, 'Treść zadania');
  expect(screen.getByLabelText('Tytuł')).toHaveValue('Moje zadanie');

  // Saved tasks: with none yet, the list says so and leads to writing the first one.
  await openStep(user, 'Zadanie');
  await user.click(
    screen.getByRole('radio', { name: 'Wybierz z moich zadań' }),
  );
  expect(
    await screen.findByText('Nie masz jeszcze zapisanych zadań'),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Napisz nowe zadanie' }));
  expect(screen.getByRole('radio', { name: 'Nowe zadanie' })).toBeChecked();
});

it('says under the task text what it lacks, without frames around the parts', async () => {
  const user = userEvent.setup();
  const ordered = vi.fn<
    (path: string, init?: RequestInit) => Promise<Response>
  >(async () => json({ content: [], page: { totalPages: 0 } }));
  stubFormFetch(ordered);
  setup('/lobbies/new');
  await openStep(user, 'Treść zadania');

  // The parts have headings; the optional ones say so.
  expect(screen.getByRole('heading', { name: 'Metoda' })).toBeVisible();
  for (const [part, word] of [
    ['Przykłady', 'zalecane'],
    ['Ograniczenia', 'opcjonalnie'],
  ])
    expect(
      within(
        screen.getByRole('heading', { name: part }).closest('section')!,
      ).getByText(word),
    ).toBeVisible();

  // No title: the field itself says so and takes the focus; nothing above the step.
  const title = screen.getByLabelText('Tytuł');
  await user.clear(title);
  await user.click(screen.getByRole('button', { name: 'Dalej: Przegląd' }));
  expect(title).toHaveFocus();
  expect(title).toHaveAccessibleDescription('Wpisz tytuł zadania.');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await user.type(title, 'Samogłoski');
  expect(title).toBeValid();

  // An example begun and not finished: its own field says so, not a dash for the participants.
  const result = screen.getByRole('textbox', { name: 'Wynik przykładu 1' });
  await user.clear(result);
  await user.click(screen.getByRole('button', { name: 'Dalej: Przegląd' }));
  expect(result).toHaveFocus();
  expect(result).toHaveAccessibleDescription(
    'Dopisz wynik przykładu 1 albo usuń ten przykład.',
  );
  // Looking at the preview is not going on: it opens, and the fields come back whole.
  await user.click(screen.getByRole('radio', { name: 'Podgląd uczestnika' }));
  expect(
    screen.getByRole('complementary', { name: 'Podgląd uczestnika' }),
  ).toBeVisible();
  await user.click(screen.getByRole('radio', { name: 'Edycja' }));
  expect(
    screen.getByRole('textbox', { name: 'Wynik przykładu 1' }),
  ).toBeValid();

  // Enter in the title goes on to the text, not over the whole step.
  await user.type(screen.getByLabelText('Tytuł'), '{Enter}');
  expect(screen.getByRole('textbox', { name: 'Opis' })).toHaveFocus();
});
