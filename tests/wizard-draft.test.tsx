import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { HistoryMove } from '../src/app/historyMove';
import { session } from '../src/features/auth/session';
import CreateLobbyPage from '../src/features/lobby/CreateLobbyPage';
import type { EditableTask } from '../src/features/lobby/lobbyApi';
import { loadJavaEditor } from '../src/features/workspace/javaEditorAhead';

vi.mock('../src/features/auth/session', async (original) => ({
  ...(await original<object>()),
  useSession: () => ({ status: 'authenticated', user: { id: 7 } }),
}));
vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    files,
  }: {
    file?: { path: string };
    files?: { path: string; content: string }[];
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        readOnly
        value={files?.find(({ path }) => path === file.path)?.content ?? ''}
      />
    ),
}));

// The wizard is drawn without waiting for the code editor: here its code is there from the start.
beforeAll(() => loadJavaEditor());

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) =>
      init?.method === 'POST' && path === '/api/tasks'
        ? json({ id: 9 }, 201)
        : json({ content: [], totalPages: 0, totalElements: 0 }),
    ),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function open(address = '/lobbies/new') {
  return render(
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route path="/lobbies/new" element={<CreateLobbyPage />} />
        <Route
          path="/profile/tasks/new"
          element={<CreateLobbyPage mode="task" example />}
        />
        <Route path="*" element={<p>Inna strona</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const nameField = () => screen.findByRole('textbox', { name: /Nazwa/ });
const step = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^Krok \\d+: ${name}`) });

it('brings back an unfinished lobby, on the step it was left on', async () => {
  const user = userEvent.setup();
  open();
  await user.type(await nameField(), 'Kolokwium');
  await user.click(step('Treść zadania'));
  await user.type(screen.getByRole('textbox', { name: /^Tytuł/ }), ' 2');

  // Left at once (a link, the browser's back): nothing waits for a save.
  cleanup();
  open();

  expect(screen.getByRole('heading', { name: 'Opisz zadanie' })).toBeVisible();
  expect(screen.getByText(/To Twoje niedokończone lobby/)).toBeVisible();
  expect(screen.getByRole('textbox', { name: /^Tytuł/ })).toHaveValue(
    'Policz małe samogłoski 2',
  );
  await user.click(step('Sesja'));
  expect(await nameField()).toHaveValue('Kolokwium');
  // Said once: the author goes on.
  expect(screen.queryByText(/To Twoje niedokończone lobby/)).toBeNull();
});

it('starts over when asked to, and can undo that', async () => {
  const user = userEvent.setup();
  open();
  await user.type(await nameField(), 'Kolokwium');
  cleanup();
  open();

  await user.click(screen.getByRole('button', { name: 'Zacznij od nowa' }));
  expect(await nameField()).toHaveValue('');
  expect(sessionStorage).toHaveLength(0);

  await user.click(screen.getByRole('button', { name: 'Cofnij' }));
  expect(await nameField()).toHaveValue('Kolokwium');
  cleanup();
  open();
  expect(await nameField()).toHaveValue('Kolokwium');
});

it('keeps nothing of a wizard only looked through', async () => {
  const user = userEvent.setup();
  open();
  for (const name of [
    'Zadanie',
    'Pliki projektu',
    'Testy i ranking',
    'Treść zadania',
    'Przegląd',
    'Sesja',
  ])
    await user.click(step(name));
  await new Promise((go) => setTimeout(go, 500));
  expect(sessionStorage).toHaveLength(0);
  cleanup();
  expect(sessionStorage).toHaveLength(0);
});

it('asks before the tab is closed only when something would be lost', async () => {
  const user = userEvent.setup();
  open();
  const asked = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(asked()).toBe(false);
  await user.type(await nameField(), 'K');
  await waitFor(() => expect(asked()).toBe(true));
});

it('forgets a task once it is saved, and keeps it apart from a lobby', async () => {
  const user = userEvent.setup();
  open('/profile/tasks/new');
  await user.click(step('Treść zadania'));
  await user.type(screen.getByRole('textbox', { name: /^Tytuł/ }), ' 2');
  cleanup();
  // A lobby is another thing: the task does not come up there.
  open();
  expect(await nameField()).toHaveValue('');
  expect(screen.queryByText(/To Twoje niedokończone/)).toBeNull();
  cleanup();

  open('/profile/tasks/new');
  expect(screen.getByText(/To Twoje niedokończone zadanie/)).toBeVisible();
  await user.click(step('Przegląd'));
  await user.click(screen.getByRole('button', { name: 'Utwórz zadanie' }));
  expect(await screen.findByText('Inna strona')).toBeInTheDocument();
  expect(sessionStorage).toHaveLength(0);
});

const saved = (overview: string): EditableTask => ({
  id: 5,
  title: 'Moje zadanie',
  description: overview,
  difficulty: 'EASY',
  files: [
    { path: 'src/A.java', type: 'EDITABLE', content: 'class A {}' },
    { path: 'src/B.java', type: 'READ_ONLY', content: 'class B {}' },
    { path: 'tests/T.java', type: 'HIDDEN_TEST', content: 'class T {}' },
  ],
  references: [],
  otherLanguages: [],
});
const edit = (task: EditableTask) =>
  render(
    <MemoryRouter>
      <CreateLobbyPage mode="task" task={task} />
    </MemoryRouter>,
  );

it('says when the saved task has changed since the unfinished edit', async () => {
  const user = userEvent.setup();
  edit(saved('Pierwsza treść'));
  await user.click(step('Treść zadania'));
  await user.type(screen.getByRole('textbox', { name: /^Tytuł/ }), ' 2');
  cleanup();

  edit(saved('Pierwsza treść'));
  expect(screen.getByText(/To Twoje niezapisane zmiany\./)).toBeVisible();
  cleanup();

  edit(saved('Treść zmieniona na innym komputerze'));
  expect(
    screen.getByText(/zapisane zadanie zmieniło się od tamtej pory/),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Odrzuć je' }));
  await user.click(step('Treść zadania'));
  expect(screen.getByRole('textbox', { name: /^Tytuł/ })).toHaveValue(
    'Moje zadanie',
  );
});

it('lets a task be saved with the example it came with, also after coming back to it', async () => {
  const user = userEvent.setup();
  // Saved long ago without a result.
  const task = saved(
    'Treść\n\n## Przykłady\n### Przykład 1\n#### Wejście\n    1',
  );
  edit(task);
  await user.click(step('Treść zadania'));
  await user.type(screen.getByRole('textbox', { name: /^Tytuł/ }), ' 2');
  cleanup();

  edit(task);
  expect(screen.getByText(/To Twoje niezapisane zmiany\./)).toBeVisible();
  await user.click(screen.getByRole('button', { name: /^Dalej/ }));

  expect(screen.queryByText(/^Dopisz wynik/)).toBeNull();
  expect(screen.getByText('Moje zadanie 2')).toBeVisible();
});

it('does not take an example removed and brought back for a change', async () => {
  const user = userEvent.setup();
  edit(
    saved(
      'Treść\n\n## Przykłady\n### Przykład 1\n#### Wejście\n    1\n#### Wynik\n    2',
    ),
  );
  await user.click(step('Treść zadania'));
  await user.click(screen.getByRole('button', { name: 'Usuń przykład 1' }));
  await user.click(await screen.findByRole('button', { name: 'Cofnij' }));
  expect(screen.getByLabelText('Wynik przykładu 1')).toHaveValue('2');
  cleanup();

  expect(sessionStorage).toHaveLength(0);
});

it('keeps the descriptions of parameters when it is left with the method half written', async () => {
  const user = userEvent.setup();
  const upload = (parameters: string) =>
    user.upload(
      screen.getByLabelText('Pliki Java do importu'),
      new File(
        [
          `public class Solution { public static int f${parameters} { return 0; } }`,
        ],
        'Solution.java',
      ),
    );
  open('/profile/tasks/new');
  await user.click(step('Pliki projektu'));
  await upload('(String text, int k)');
  await user.click(step('Treść zadania'));
  await user.type(screen.getByLabelText('Opis parametru text'), 'Napis.');
  await user.type(screen.getByLabelText('Opis parametru k'), 'Ile.');
  await user.click(step('Pliki projektu'));
  await upload('()');
  await screen.findByText(/^Zaktualizowano/);
  cleanup();

  open('/profile/tasks/new');
  await upload('(String text, int limit)');
  await user.click(step('Treść zadania'));

  expect(screen.getByLabelText('Opis parametru text')).toHaveValue('Napis.');
  expect(screen.getByLabelText('Opis parametru limit')).toHaveValue('Ile.');
});

it('gives a new file its own number after an unfinished project comes back', async () => {
  const user = userEvent.setup();
  edit(saved('Treść'));
  // One file is taken out: the numbers left are 0 and 2.
  await user.pointer({
    keys: '[MouseRight]',
    target: screen.getByRole('button', { name: /src\/B\.java/ }),
  });
  await user.click(await screen.findByRole('menuitem', { name: /Usuń/ }));
  cleanup();

  edit(saved('Treść'));
  expect(screen.queryByRole('button', { name: /src\/B\.java/ })).toBeNull();
  const kept = () =>
    (
      JSON.parse(sessionStorage.getItem(sessionStorage.key(0)!)!) as {
        files: { key: number }[];
      }
    ).files.map(({ key }) => key);
  await user.click(screen.getByRole('button', { name: /Dodaj/ }));
  await user.click(await screen.findByRole('menuitem', { name: 'Nowy plik' }));
  await waitFor(() => expect(kept()).toHaveLength(3));
  expect(new Set(kept()).size).toBe(3);
});

it('leaves nothing unfinished behind a task saved after the page was left', async () => {
  const user = userEvent.setup();
  let answer = () => {};
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (init?.method !== 'POST' || path !== '/api/tasks')
        return json({ content: [], totalPages: 0, totalElements: 0 });
      await new Promise<void>((go) => {
        answer = go;
      });
      return json({ id: 9 }, 201);
    }),
  );
  open('/profile/tasks/new');
  await user.click(step('Treść zadania'));
  await user.type(screen.getByRole('textbox', { name: /^Tytuł/ }), ' 2');
  await user.click(step('Przegląd'));
  await user.click(screen.getByRole('button', { name: 'Utwórz zadanie' }));
  await waitFor(() =>
    expect(screen.getByText('Zapisywanie zadania…')).toBeInTheDocument(),
  );
  cleanup();
  expect(sessionStorage).toHaveLength(1);

  answer();
  await waitFor(() => expect(sessionStorage).toHaveLength(0));
});

it('lets the step go out before the next one opens, and stays when asked back', async () => {
  const cancel = vi.fn();
  const animate = vi.fn<(keyframes: Keyframe[]) => Animation>(
    () => ({ cancel, addEventListener: () => {} }) as unknown as Animation,
  );
  open();
  await nameField();
  Element.prototype.animate = animate as unknown as Element['animate'];
  vi.useFakeTimers();
  const heading = () => screen.getByRole('heading', { level: 2 }).textContent;
  try {
    // Answered at once (the content fades), with the step still there.
    fireEvent.click(step('Zadanie'));
    expect(animate.mock.calls[0]![0].at(-1)).toMatchObject({ opacity: 0 });
    expect(heading()).toBe('Ustaw sesję');

    // The same again changes nothing; back to the one shown: it stays.
    fireEvent.click(step('Zadanie'));
    expect(animate).toHaveBeenCalledTimes(1);
    fireEvent.click(step('Sesja'));
    expect(cancel).toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(400));
    expect(heading()).toBe('Ustaw sesję');

    fireEvent.click(step('Zadanie'));
    act(() => vi.advanceTimersByTime(400));
    expect(heading()).toBe('Nad czym będą pracować uczestnicy?');
  } finally {
    vi.useRealTimers();
    Reflect.deleteProperty(Element.prototype, 'animate');
  }
});

it('shows the description in the summary as the participant reads it', async () => {
  const user = userEvent.setup();
  open();
  await nameField();
  await user.click(step('Przegląd'));
  const excerpt = document.querySelector('.wizard-review-excerpt')!;
  expect(excerpt.textContent).not.toContain('`');
  expect(excerpt.querySelector('code')).toHaveTextContent('countVowels');
});

it('opens with the very task „Użyj w lobby” was pressed at, also over an unfinished lobby', async () => {
  const task = (id: number, title: string) => ({
    id,
    catalogNumber: null,
    title,
    difficulty: 'EASY',
    tags: [],
    languages: ['JAVA'],
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      json({
        content: [task(5, 'Piąte'), task(7, 'Siódme')],
        page: { size: 20, number: 0, totalElements: 2, totalPages: 1 },
      }),
    ),
  );
  /** By a link, or by the browser's back or a reload. */
  const come = (byHistory: boolean, state?: { taskTitle: string }) => {
    cleanup();
    render(
      <HistoryMove value={byHistory}>
        <MemoryRouter
          initialEntries={[
            { pathname: '/lobbies/new', search: '?task=5', state },
          ]}
        >
          <CreateLobbyPage />
        </MemoryRouter>
      </HistoryMove>,
    );
  };
  const user = userEvent.setup();
  const pressed = { taskTitle: 'Piąte' };
  come(false, pressed);
  await user.type(await nameField(), 'Kolokwium');
  await user.click(step('Zadanie'));
  await user.click(await screen.findByRole('checkbox', { name: /Siódme/ }));

  // Reloaded, it is as it was left.
  come(true, pressed);
  expect(await screen.findByRole('checkbox', { name: /Siódme/ })).toBeChecked();
  // So it is after signing in anew: the same address, but nobody pressed the button.
  come(false);
  expect(await screen.findByRole('checkbox', { name: /Siódme/ })).toBeChecked();
  // Come to again by the button at the fifth: that one, and the rest as it was.
  come(false, pressed);
  await user.click(step('Zadanie'));
  expect(await screen.findByRole('checkbox', { name: /Piąte/ })).toBeChecked();
  await user.click(step('Sesja'));
  expect(await nameField()).toHaveValue('Kolokwium');
});

it('knows of a task saved after the page was left, when the lobby then failed', async () => {
  const user = userEvent.setup();
  let answer = () => {};
  const saved: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (init?.method !== 'POST')
        return json({ content: [], totalPages: 0, totalElements: 0 });
      saved.push(path);
      if (path !== '/api/tasks') return json({ code: 'NETWORK_ERROR' }, 503);
      await new Promise<void>((go) => {
        answer = go;
      });
      return json({ id: 9 }, 201);
    }),
  );
  open();
  await user.type(await nameField(), 'Kolokwium');
  await user.click(step('Przegląd'));
  await user.click(screen.getByRole('button', { name: 'Utwórz lobby' }));
  await waitFor(() => expect(saved).toEqual(['/api/tasks']));
  // Left before the task's save is answered.
  cleanup();
  answer();
  await waitFor(() => expect(saved).toEqual(['/api/tasks', '/api/lobbies']));

  // Back: the task is there already, so only the lobby is asked for.
  open();
  await user.click(step('Przegląd'));
  await user.click(await screen.findByRole('button', { name: 'Utwórz lobby' }));
  await waitFor(() =>
    expect(saved).toEqual(['/api/tasks', '/api/lobbies', '/api/lobbies']),
  );
});
