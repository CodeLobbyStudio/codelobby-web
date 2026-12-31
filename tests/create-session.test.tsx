import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import CreateLobbyPage from '../src/features/lobby/CreateLobbyPage';
import {
  rememberSession,
  sessionDefaults,
} from '../src/features/lobby/sessionDefaults';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

const storageKey = 'codelobby.lobby.settings';
const usual = { seats: 20, minutes: 30, source: 'new', start: 'example' };
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
const saved = [
  { id: 540, title: 'Pamięć podręczna LRU', languages: ['JAVA'] },
  { id: 539, title: 'Policz małe samogłoski', languages: ['JAVA'] },
  { id: 12, title: 'Zadanie w C++', languages: ['CPP'] },
];
/** The author's saved tasks on the server (everything else is not there). */
function saveTasks(content: unknown[], page: object = { totalPages: 1 }) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) =>
      path === '/api/tasks/mine?page=0&size=20'
        ? json({ content, page })
        : json({ code: 'NOT_FOUND' }, 404),
    ),
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(session, 'getAccessToken').mockReturnValue('host-token');
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{}', { status: 404 })),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open(mouse: boolean, entry: string | object = '/lobbies/new') {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: mouse && query.includes('hover: hover'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  render(
    <MemoryRouter initialEntries={[entry]}>
      <CreateLobbyPage />
    </MemoryRouter>,
  );
}

const twoFrames = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );

describe('the first step of „Utwórz lobby”', () => {
  it('starts with room for everybody, then with what the last lobby had', () => {
    expect(sessionDefaults()).toEqual(usual);
    const last = {
      seats: 10,
      minutes: 45,
      source: 'saved',
      start: 'blank',
    } as const;
    rememberSession(last);
    expect(sessionDefaults()).toEqual(last);
    // Kept before the kind of task was.
    localStorage.setItem(storageKey, '{"seats":10,"minutes":45}');
    expect(sessionDefaults()).toEqual({ ...usual, seats: 10, minutes: 45 });
  });

  it.each([
    'not json',
    '7',
    '{"seats":1,"minutes":30}',
    '{"seats":21,"minutes":30}',
    '{"seats":10,"minutes":500}',
    '{"seats":"10","minutes":30}',
    '{"seats":10}',
  ])('goes back to the usual values for %s', (stored) => {
    localStorage.setItem(storageKey, stored);
    expect(sessionDefaults()).toEqual(usual);
  });

  it('shows the remembered values, an unusual one in its own field', () => {
    rememberSession({
      seats: 12,
      minutes: 45,
      source: 'new',
      start: 'example',
    });
    open(false);
    expect(screen.getByRole('textbox', { name: 'Liczba miejsc' })).toHaveValue(
      '12',
    );
    expect(screen.getByRole('radio', { name: '45 minut' })).toBeChecked();
  });

  it('lets one type the name at once with a mouse', async () => {
    open(true);
    expect(screen.getByRole('radio', { name: '20 osób' })).toBeChecked();
    await waitFor(() =>
      expect(screen.getByLabelText('Nazwa lobby')).toHaveFocus(),
    );
  });

  it('brings up no keyboard on a phone', async () => {
    open(false);
    await twoFrames();
    expect(screen.getByLabelText('Nazwa lobby')).not.toHaveFocus();
  });
});

describe('the step „Zadanie” of „Utwórz lobby”', () => {
  const step = (name: string) =>
    screen.getByRole('button', { name: new RegExp(`^Krok \\d+: ${name}`) });
  const steps = () => screen.getAllByRole('button', { name: /^Krok \d+: / });
  const row = (label: string) =>
    within(
      screen
        .getByText(label, { selector: '.wizard-review-label' })
        .closest('li')!,
    );

  it('says how many tasks are saved before one looks', async () => {
    saveTasks(saved);
    open(false);
    await userEvent.click(step('Zadanie'));
    // Only the ones in Java can be used.
    expect(await screen.findByText('Masz 2 zapisane zadania.')).toBeVisible();
    expect(
      screen.getByRole('group', { name: 'Od czego zaczniesz?' }),
    ).toBeVisible();
  });

  it('counts the tasks of all the pages, and says when there are none', async () => {
    saveTasks(saved, { totalPages: 3, totalElements: 45 });
    open(false);
    await userEvent.click(step('Zadanie'));
    expect(await screen.findByText('Masz 45 zapisanych zadań.')).toBeVisible();
  });

  it('says what is missing right above the list, and shows the chosen title at the end', async () => {
    saveTasks(saved);
    open(false);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nazwa lobby'), 'Laboratorium');
    await user.click(step('Zadanie'));
    await user.click(
      screen.getByRole('radio', { name: 'Wybierz z moich zadań' }),
    );
    const list = screen.getByRole('group', { name: 'Twoje zadania' });
    expect(list).toBeValid();
    const [first] = await within(list).findAllByRole('checkbox');
    await user.click(screen.getByRole('button', { name: 'Dalej: Przegląd' }));
    expect(list).toBeInvalid();
    expect(list).toHaveAccessibleDescription(
      'Wybierz co najmniej jedno zadanie.',
    );
    expect(first).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(first!);
    expect(list).toBeValid();
    expect(
      screen.queryByText('Wybierz co najmniej jedno zadanie.'),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Dalej: Przegląd' }));
    expect(row('Zadanie').getByText('Pamięć podręczna LRU')).toBeVisible();
    expect(row('Zadanie').getByText('Z Twoich zadań · #540')).toBeVisible();

    // A second one: the session has them in the order they were picked.
    await user.click(step('Zadanie'));
    const box = (name: RegExp) => screen.getByRole('checkbox', { name });
    await user.click(box(/^Pamięć/));
    await user.click(box(/^Policz/));
    await user.click(box(/^Pamięć/));
    expect(box(/^Policz/)).toHaveAccessibleName(/1\. w sesji$/);
    expect(box(/^Pamięć/)).toHaveAccessibleName(/2\. w sesji$/);
    await user.click(step('Przegląd'));
    expect(
      row('Zadania').getByText('2 zadania w tej kolejności'),
    ).toBeVisible();
    expect(
      row('Zadania').getByText(/^1\. .+ · 2\. Pamięć podręczna LRU$/),
    ).toBeVisible();
  });

  it('shows the title that came with „Użyj w lobby”, also one from a later page', async () => {
    saveTasks(saved);
    open(false, {
      pathname: '/lobbies/new',
      search: '?task=77',
      state: { taskTitle: 'Najdłuższy palindrom' },
    });
    await userEvent.click(step('Przegląd'));
    expect(row('Zadanie').getByText('Najdłuższy palindrom')).toBeVisible();
    expect(row('Zadanie').getByText('Z Twoich zadań · #77')).toBeVisible();
  });

  it('notes an example left as it was, until something in it changes', async () => {
    saveTasks([saved[0]]);
    open(false);
    const user = userEvent.setup();
    await user.click(step('Przegląd'));
    expect(
      row('Zadanie').getByText(
        'To przykład bez zmian. Zapisze się w Twoich zadaniach.',
      ),
    ).toBeVisible();
    await user.click(step('Treść zadania'));
    await user.type(screen.getByLabelText('Tytuł'), ' i cyfry');
    await user.click(step('Przegląd'));
    expect(
      row('Zadanie').getByText('Nowe, zapisze się w Twoich zadaniach'),
    ).toBeVisible();
  });

  it('tells apart one more copy of the example', async () => {
    saveTasks(saved);
    open(false);
    await userEvent.click(step('Przegląd'));
    expect(
      await screen.findByText(
        'To przykład bez zmian. Masz już zadanie o tym tytule, powstanie kolejne.',
      ),
    ).toBeVisible();
  });

  it('opens on the saved tasks when the last lobby had one', async () => {
    rememberSession({
      seats: 20,
      minutes: 30,
      source: 'saved',
      start: 'example',
    });
    saveTasks(saved);
    open(false);
    expect(steps()).toHaveLength(3);
    await userEvent.click(step('Zadanie'));
    expect(
      screen.getByRole('radio', { name: 'Wybierz z moich zadań' }),
    ).toBeChecked();
    expect(
      await screen.findByRole('checkbox', { name: /^Pamięć podręczna LRU/ }),
    ).not.toBeChecked();
  });

  it('starts a new task after all when nothing is saved any more', async () => {
    rememberSession({
      seats: 20,
      minutes: 30,
      source: 'saved',
      start: 'blank',
    });
    saveTasks([], { totalPages: 0, totalElements: 0 });
    open(false);
    await waitFor(() => expect(steps()).toHaveLength(6));
    await userEvent.click(step('Zadanie'));
    expect(screen.getByRole('radio', { name: 'Nowe zadanie' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Puste zadanie' })).toBeChecked();
    expect(
      screen.getByText(
        'Nie masz jeszcze zapisanych zadań. Nowe zapisze się tutaj samo.',
      ),
    ).toBeVisible();
    // Chosen by hand, the empty list stays and says what it is for.
    await userEvent.click(
      screen.getByRole('radio', { name: 'Wybierz z moich zadań' }),
    );
    expect(
      screen.getByRole('button', { name: 'Napisz nowe zadanie' }),
    ).toBeVisible();
  });
});
