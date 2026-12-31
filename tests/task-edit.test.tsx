import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { TaskWizardShowcase } from '../src/app/pages/profile/TaskWizardShowcase';
import { session } from '../src/features/auth/session';
import EditTaskPage from '../src/features/lobby/EditTaskPage';
import { javaExample } from '../src/features/lobby/javaExample';
import MyTasksPage from '../src/features/lobby/MyTasksPage';
import { dropTaskLists } from '../src/features/lobby/taskListAhead';
import {
  formatTaskDescription,
  parseTaskDescription,
} from '../src/features/workspace/formatTaskDescription';
import { loadJavaEditor } from '../src/features/workspace/javaEditorAhead';

// The wizard is drawn without waiting for the code editor: here its code is there from the start.
beforeAll(() => loadJavaEditor());

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({
    file,
    content,
    onChange,
  }: {
    file?: { path: string };
    content?: string;
    onChange: (path: string, content: string) => void;
  }) =>
    file && (
      <textarea
        aria-label={file.path}
        value={content}
        onChange={(event) => onChange(file.path, event.target.value)}
      />
    ),
}));

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

describe('parseTaskDescription', () => {
  it('turns a creator description back into the same fields', () => {
    const description = formatTaskDescription('Policz samogłoski.', {
      input: 'Tekst do sprawdzenia.',
      output: 'Liczba samogłosek.',
      examples: [{ id: 4, input: 'abc', output: '1', explanation: '' }],
      constraints: [{ id: 9, text: 'Niepusty\ntekst.' }],
    });

    const parsed = parseTaskDescription(description);

    expect(parsed.overview).toBe('Policz samogłoski.');
    expect(parsed.sections).toMatchObject({
      input: 'Tekst do sprawdzenia.',
      output: 'Liczba samogłosek.',
      examples: [{ input: 'abc', output: '1', explanation: '' }],
      constraints: [{ text: 'Niepusty\ntekst.' }],
    });
    // Negative ids never collide with the ids the editor gives new items.
    expect(parsed.sections.examples?.[0].id).toBeLessThan(0);
    expect(formatTaskDescription(parsed.overview, parsed.sections)).toBe(
      description,
    );
  });

  it('keeps sections it cannot represent in the overview', () => {
    const parsed = parseTaskDescription(
      'Wstęp.\n\n## Przykłady\nDowolny opis bez struktury.',
    );

    expect(parsed.sections.examples).toBeUndefined();
    expect(parsed.overview).toBe(
      'Wstęp.\n\n## Przykłady\nDowolny opis bez struktury.',
    );
  });

  it('reads tasks saved with the old headings and saves the new ones', () => {
    const parsed = parseTaskDescription(
      'Policz samogłoski.\n\n## Dane wejściowe\nTekst.\n\n## Wynik\nLiczba.',
    );

    expect(parsed.sections).toEqual({ input: 'Tekst.', output: 'Liczba.' });
    expect(formatTaskDescription(parsed.overview, parsed.sections)).toBe(
      'Policz samogłoski.\n\n## Parametry\nTekst.\n\n## Zwraca\nLiczba.',
    );
  });
});

describe('editing a saved task', () => {
  const java = javaExample.languages[0];
  const cpp = {
    language: 'CPP',
    files: [{ path: 'main.cpp', type: 'EDITABLE', content: '// C++' }],
  };
  const saved = {
    id: 5,
    title: 'Policz małe samogłoski',
    description: formatTaskDescription(javaExample.description, {
      input: 'Tekst.',
    }),
    difficulty: 'EASY',
    languages: [java, cpp],
  };

  beforeEach(() => {
    vi.spyOn(session, 'getAccessToken').mockReturnValue('author-token');
  });

  afterEach(() => {
    dropTaskLists();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('does not save over what was changed elsewhere meanwhile, unless told to', async () => {
    let now = { ...saved };
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') return json({ id: 5 });
      if (url.endsWith('/tasks/5/edit')) return json(now);
      return json({ content: [], page: { totalPages: 0 } });
    });
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/profile/tasks/5']}>
        <Routes>
          <Route path="/profile/tasks" element={<p>Lista</p>} />
          <Route element={<TaskWizardShowcase user={null} editing />}>
            <Route path="/profile/tasks/:taskId" element={<EditTaskPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    const puts = () =>
      fetch.mock.calls.filter(([, init]) => init?.method === 'PUT');
    const open = (step: number) =>
      user.click(
        screen.getByRole('button', { name: new RegExp(`^Krok ${step}: `) }),
      );
    await screen.findByRole('heading', { level: 1, name: 'Edytuj zadanie' });
    await open(3);
    await user.type(screen.getByLabelText('Tytuł'), ' A');
    await open(4);
    now = { ...saved, title: 'Poprawione w drugiej karcie' };
    await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'To zadanie zmieniono tymczasem w innym oknie',
    );
    expect(puts()).toHaveLength(0);

    // The newer one instead, with this form a click away.
    await user.click(screen.getByRole('button', { name: 'Otwórz nowszą' }));
    expect(screen.getByRole('button', { name: 'Cofnij' })).toBeVisible();
    await open(3);
    expect(screen.getByLabelText('Tytuł')).toHaveValue(now.title);

    // Changed once more: asked again, and saved over when the author says so.
    await user.type(screen.getByLabelText('Tytuł'), ' B');
    now = { ...saved, title: 'Poprawione jeszcze raz' };
    await open(4);
    await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await user.click(
      await screen.findByRole('button', { name: 'Zapisz moją wersję' }),
    );
    expect(await screen.findByText('Lista')).toBeVisible();
    expect(puts()).toHaveLength(1);
    expect(JSON.parse(String(puts()[0]![1]!.body)).title).toBe(
      'Poprawione w drugiej karcie B',
    );
  }, 15_000);

  it('knows its own save again when the answers to it were lost', async () => {
    let now = { ...saved };
    let lose = 1;
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        const { title, description, languages } = JSON.parse(String(init.body));
        now = { ...saved, title, description, languages };
        return lose-- > 0
          ? json({ code: 'GATEWAY_TIMEOUT' }, 504)
          : json({ id: 5 });
      }
      if (url.endsWith('/tasks/5/edit')) return json(now);
      return json({ content: [], page: { totalPages: 0 } });
    });
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/profile/tasks/5']}>
        <Routes>
          <Route path="/profile/tasks" element={<p>Lista</p>} />
          <Route element={<TaskWizardShowcase user={null} editing />}>
            <Route path="/profile/tasks/:taskId" element={<EditTaskPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    const open = (step: number) =>
      user.click(
        screen.getByRole('button', { name: new RegExp(`^Krok ${step}: `) }),
      );
    await screen.findByRole('heading', { level: 1, name: 'Edytuj zadanie' });
    await open(3);
    await user.type(screen.getByLabelText('Tytuł'), ' A');
    await open(4);
    await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await screen.findByRole('alert');
    // Written further before trying again: what the server has is still this author's own.
    await open(3);
    await user.type(screen.getByLabelText('Tytuł'), 'B');
    await open(4);
    await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    expect(await screen.findByText('Lista')).toBeVisible();
    expect(now.title).toBe(`${saved.title} AB`);
  }, 15_000);

  it('opens the task from the list and saves the changed copy', async () => {
    const fetch = vi.fn((url: string, init?: RequestInit) => {
      if (url.endsWith('/tasks/mine?page=0&size=20')) {
        return Promise.resolve(
          json({
            content: [
              { id: 5, title: saved.title, languages: ['JAVA', 'CPP'] },
            ],
            page: { totalPages: 1 },
          }),
        );
      }
      if (url.endsWith('/tasks/5/edit')) return Promise.resolve(json(saved));
      if (url.endsWith('/tasks/5') && init?.method === 'PUT') {
        return Promise.resolve(json({ id: 5 }));
      }
      return Promise.resolve(json({ code: 'UNEXPECTED' }, 500));
    });
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/profile/tasks']}>
        <Routes>
          <Route path="/profile/tasks" element={<MyTasksPage />} />
          <Route element={<TaskWizardShowcase user={null} editing />}>
            <Route path="/profile/tasks/:taskId" element={<EditTaskPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await user.click(
      await screen.findByRole('link', { name: 'Policz małe samogłoski' }),
    );

    // The wizard of „Utwórz lobby”, from the files (nothing to start from: the task is there).
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Edytuj zadanie' }),
    ).toBeVisible();
    expect(
      screen
        .getAllByRole('button', { name: /^Krok \d+: / })
        .map((step) => step.getAttribute('aria-label')),
    ).toEqual([
      'Krok 1: Pliki projektu',
      'Krok 2: Testy i ranking',
      'Krok 3: Treść zadania',
      'Krok 4: Przegląd',
    ]);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Pliki projektu' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: /^Krok 3: / }));
    expect(screen.getByLabelText('Tytuł')).toHaveValue(saved.title);
    expect(screen.getByRole('textbox', { name: 'Opis' })).toHaveValue(
      javaExample.description,
    );
    expect(screen.getByLabelText('Uwagi o parametrach')).toHaveValue('Tekst.');
    expect(
      screen.queryByRole('button', { name: 'Wstaw przykład' }),
    ).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText('Tytuł'));
    await user.type(screen.getByLabelText('Tytuł'), 'Policz samogłoski');
    await user.click(screen.getByRole('button', { name: /^Krok 4: / }));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Zapisać zmiany?' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));

    const put = await waitFor(() => {
      const call = fetch.mock.calls.find(([, init]) => init?.method === 'PUT');
      expect(call).toBeDefined();
      return call!;
    });
    expect(put[0]).toMatch(/\/tasks\/5$/);
    const body = JSON.parse(String(put[1]?.body));
    expect(body).toMatchObject({
      title: 'Policz samogłoski',
      // The method comes from the code: its signature, parameter and return type are
      // added to the saved description; the notes about the parameters stay.
      description:
        javaExample.description +
        '\n\n## Metoda\n`int countVowels(String text)`\n\n## Parametry\n- `text` (String)\n\nTekst.\n\n## Zwraca\n- `int`',
      difficulty: 'EASY',
    });
    expect(body.languages).toEqual([
      expect.objectContaining({
        language: 'JAVA',
        files: java.files,
        javaPublicTests: java.javaPublicTests,
        javaHiddenTests: java.javaHiddenTests,
      }),
      cpp,
    ]);
    // Back on the list (its title is the profile page's, not the list's own).
    expect(
      await screen.findByRole('link', { name: 'Utwórz zadanie' }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Policz małe samogłoski' }),
    ).toBeVisible();
  });

  it('explains when the task belongs to someone else', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(json({ code: 'TASK_ACCESS_DENIED' }, 403)),
    );
    render(
      <MemoryRouter initialEntries={['/profile/tasks/6']}>
        <Routes>
          <Route path="/profile/tasks/:taskId" element={<EditTaskPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Możesz edytować tylko własne zadania.',
    );
    expect(
      screen.getByRole('link', { name: /Wróć do moich zadań/ }),
    ).toHaveAttribute('href', '/profile/tasks');
  });
});
