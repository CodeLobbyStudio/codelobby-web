import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import MyTasksPage from '../src/features/lobby/MyTasksPage';
import {
  dropTaskLists,
  fetchTaskListAhead,
  taskListAnew,
} from '../src/features/lobby/taskListAhead';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

function showList(content: unknown[]) {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        json({ content, page: { totalPages: content.length ? 1 : 0 } }),
      ),
  );
  render(
    <MemoryRouter>
      <MyTasksPage />
    </MemoryRouter>,
  );
}

describe('Moje zadania', () => {
  beforeEach(() => {
    vi.spyOn(session, 'getAccessToken').mockReturnValue('author-token');
  });

  afterEach(() => {
    dropTaskLists();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('stands whole in its first picture when it was got ready on the way, and asks for it once', async () => {
    const list = (titles: string[]) =>
      json({
        content: titles.map((title, id) => ({
          id: id + 1,
          title,
          languages: ['JAVA'],
        })),
        page: { totalPages: 1, totalElements: titles.length },
      });
    const many = Array.from({ length: 9 }, (_, i) => `Zadanie ${i + 1}`);
    const fetch = vi.fn(async () => list(many));
    vi.stubGlobal('fetch', fetch);
    const page = (
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>
    );
    await fetchTaskListAhead();
    const first = render(page);
    // At once, with the field that a long list has.
    expect(screen.getByText('Zadanie 9')).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
    await new Promise((go) => setTimeout(go, 30));
    expect(fetch).toHaveBeenCalledOnce();
    first.unmount();
    // After a task is saved the list is a new one.
    fetch.mockImplementation(async () => list(['Zadanie po zmianie']));
    await taskListAnew();
    render(page);
    expect(screen.getByText('Zadanie po zmianie')).toBeInTheDocument();
    expect(screen.queryByText('Zadanie 9')).toBeNull();
  });

  it('tells two tasks of the same title apart, each with its own actions', async () => {
    showList([
      {
        id: 5,
        title: 'Policz samogłoski',
        difficulty: 'EASY',
        languages: ['JAVA'],
        tags: [{ name: 'Napisy', slug: 'napisy' }],
      },
      {
        id: 9,
        title: 'Policz samogłoski',
        difficulty: 'HARD',
        languages: ['JAVA', 'CPP'],
        tags: [],
      },
    ]);

    const titles = await screen.findAllByRole('link', {
      name: 'Policz samogłoski',
    });
    expect(titles.map((link) => link.getAttribute('href'))).toEqual([
      '/profile/tasks/5',
      '/profile/tasks/9',
    ]);
    // The quieter line under each title is read with it: number, difficulty in words, language.
    expect(titles[0]).toHaveAccessibleDescription('Nr 5, Łatwe, Java');
    expect(titles[1]).toHaveAccessibleDescription('Nr 9, Trudne, Java, C++');
    // "Użyj w lobby" apart, naming the task it is for.
    expect(
      screen.getByRole('link', {
        name: 'Użyj w lobby: Policz samogłoski, nr 9',
      }),
    ).toHaveAttribute('href', '/lobbies/new?task=9');
    // In the list's head, beside its name, once the page knows there are tasks.
    expect(
      screen.getByRole('heading', { name: 'Zapisane zadania' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Utwórz zadanie' }),
    ).toHaveAttribute('href', '/profile/tasks/new');
  });

  it('copies a task, and deletes one only after a question', async () => {
    let tasks = [
      { id: 5, title: 'Suma', difficulty: null, languages: ['JAVA'], tags: [] },
    ];
    const fetch = vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/tasks/5/duplicate') {
        tasks = [...tasks, { ...tasks[0]!, id: 6, title: 'Suma (kopia)' }];
        return json({ id: 6 }, 201);
      }
      if (init?.method === 'DELETE') {
        tasks = tasks.filter(({ id }) => `/api/tasks/${id}` !== path);
        return new Response(null, { status: 204 });
      }
      return json({
        content: tasks,
        page: { totalPages: 1, totalElements: tasks.length },
      });
    });
    vi.stubGlobal('fetch', fetch);
    render(
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>,
    );
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Suma, nr 5' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Utwórz kopię' }));
    expect(
      await screen.findByRole('link', { name: 'Suma (kopia)' }),
    ).toBeVisible();
    expect(screen.getByText('Skopiowano zadanie „Suma”.')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Więcej: Suma, nr 5' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Usuń zadanie' }));
    const question = within(
      screen.getByRole('dialog', { name: 'Usunąć zadanie?' }),
    );
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(
      false,
    );
    await user.click(question.getByRole('button', { name: 'Usuń zadanie' }));
    expect(
      await screen.findByText('Usunięto zadanie „Suma”.'),
    ).toBeInTheDocument();
    expect(await screen.findAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Suma (kopia)' })).toBeVisible();
  });

  it('finds tasks by their title once there are many', async () => {
    const all = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      title: index === 7 ? 'Najkrótsza podtablica' : `Zadanie ${index + 1}`,
      difficulty: null,
      languages: ['JAVA'],
      tags: [],
    }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        const title = new URL(path, 'http://x').searchParams.get('title') ?? '';
        const content = all.filter((task) =>
          task.title.toLowerCase().includes(title.toLowerCase()),
        );
        return json({
          content,
          page: {
            totalPages: content.length ? 1 : 0,
            totalElements: content.length,
          },
        });
      }),
    );
    render(
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>,
    );
    const user = userEvent.setup();
    const field = await screen.findByRole('searchbox', {
      name: 'Szukaj w tytułach zadań',
    });
    await user.type(field, 'podtab');
    expect(
      await screen.findByText('Znalezione zadania: 1'),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(field).toHaveFocus();
    await user.clear(field);
    await user.type(field, 'xyz');
    expect(
      await screen.findByText('Nie masz zadania z „xyz” w tytule.'),
    ).toBeVisible();
    // Nothing found is not the same as having no tasks.
    expect(screen.queryByText('Nie masz jeszcze zadań')).toBeNull();
  });

  it('narrows the list as one types, keeping the rows that stay, and asks the server only then', async () => {
    const titles = ['Drzewo', 'Łąka', 'Drabina', 'Fala', 'Mapa', 'Stos'];
    const all = [...titles, 'Kopiec', 'Graf', 'Zbiór'].map((title, id) => ({
      id: id + 1,
      title,
      languages: ['JAVA'],
    }));
    const fetch = vi.fn(async (path: string) => {
      const words = new URL(path, 'http://x').searchParams.get('title') ?? '';
      const found = all.filter(({ title }) =>
        title.toLowerCase().includes(words.toLowerCase()),
      );
      return json({
        content: found,
        page: { totalPages: 1, totalElements: found.length },
      });
    });
    vi.stubGlobal('fetch', fetch);
    render(
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>,
    );
    const row = await screen.findByRole('link', { name: 'Drabina' });
    const user = userEvent.setup();
    const asked = fetch.mock.calls.length;
    await user.type(screen.getByRole('searchbox'), 'dr');
    // At once, and the very same rows: nothing is made anew under the eyes.
    expect(screen.queryByRole('link', { name: 'Fala' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Drabina' })).toBe(row);
    expect(fetch.mock.calls).toHaveLength(asked);
    // Found without its marks, as the server finds it.
    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'lak');
    expect(await screen.findByRole('link', { name: 'Łąka' })).toBeVisible();
  });

  it('keeps the focus among the pages when one is turned', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const page = Number(/page=(\d)/.exec(url)?.[1]);
        return json({
          content: [
            { id: page + 1, title: `Zadanie ${page}`, languages: ['JAVA'] },
          ],
          page: { totalPages: 3 },
        });
      }),
    );
    render(
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>,
    );
    await screen.findByText('Zadanie 0');
    // Nothing turned yet: the focus is left alone.
    expect(document.body).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Następne' }));
    await screen.findByText('Zadanie 1');
    expect(document.activeElement).toHaveTextContent('Strona 2 z 3');
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Następne' })).toHaveFocus();
  });

  it('opens again on the page a task was opened from, or on the last one left', async () => {
    let pages = 3;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const page = Number(/page=(\d)/.exec(url)?.[1]);
        return json({
          content:
            page < pages
              ? [
                  {
                    id: page + 1,
                    title: `Zadanie ${page}`,
                    languages: ['JAVA'],
                  },
                ]
              : [],
          page: { totalPages: pages },
        });
      }),
    );
    const list = (
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>
    );
    const first = render(list);
    await screen.findByText('Zadanie 0');
    await userEvent.click(screen.getByRole('button', { name: 'Następne' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Następne' }),
    );
    await userEvent.click(
      await screen.findByRole('link', { name: 'Zadanie 2' }),
    );
    first.unmount();
    const second = render(list);
    expect(await screen.findByText('Zadanie 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Zadanie 2' }));
    second.unmount();
    // The only task of the last page was deleted meanwhile.
    pages = 2;
    const third = render(list);
    expect(await screen.findByText('Zadanie 1')).toBeInTheDocument();
    third.unmount();
    // Come to another way, the list starts at its first page.
    render(list);
    expect(await screen.findByText('Zadanie 0')).toBeInTheDocument();
  });

  it('invites to the first task when there is none', async () => {
    showList([]);

    const empty = await screen.findByRole('heading', {
      name: 'Nie masz jeszcze zadań',
    });
    expect(empty).toBeVisible();
    const box = within(empty.parentElement!);
    expect(box.getByText(/przygotujesz raz/)).toBeVisible();
    expect(
      box.getByRole('link', { name: 'Utwórz pierwsze zadanie' }),
    ).toHaveAttribute('href', '/profile/tasks/new');
    expect(
      screen.queryByRole('link', { name: 'Utwórz zadanie' }),
    ).not.toBeInTheDocument();
  });
});
