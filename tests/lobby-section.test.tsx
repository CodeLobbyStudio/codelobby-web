import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  Link,
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HistoryMove } from '../src/app/historyMove';
import { RouteEffects } from '../src/app/RouteEffects';
import { session } from '../src/features/auth/session';
import { pullBackOf } from '../src/features/lobby/flowMotion';
import {
  askForLobbiesEarly,
  fetchLobbiesAhead,
  knownLobbies,
  rememberLobbies,
  takeLobbiesEarly,
  warmLobbies,
} from '../src/features/lobby/lobbyAhead';
import type { LobbySummary } from '../src/features/lobby/lobbyApi';
import { LobbyShowcase } from '../src/features/lobby/LobbyShowcase';
import { MyLobbiesPage } from '../src/features/lobby/MyLobbiesPage';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const row = (id: number, status = 'FINISHED'): LobbySummary =>
  ({
    id,
    name: `Sesja ${id}`,
    status,
    role: 'HOST',
    resultsPublished: false,
  }) as LobbySummary;

const lobby = (id: number, status = 'FINISHED') => ({
  ...row(id, status),
  joinCode: 'ABCD1234',
  maxParticipants: 2,
  durationMinutes: 30,
  endsAt: null,
  startedAt: null,
  allowedLanguages: ['JAVA'],
  memberCount: 1,
  evaluationRequested: false,
  members: [],
  tasks: [],
});

/** How many times each address was asked for. */
function asked(fetch: ReturnType<typeof vi.fn>, path: string) {
  return fetch.mock.calls.filter(([url]) => url === path).length;
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the switch of the lobby section', () => {
  /** Where the panel's top lies on the page; the site's bar is not drawn here. */
  const panelTop = 400;
  const place = (top: number) =>
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: top,
    });
  const scrollTo = (top: number) => {
    place(top);
    fireEvent.scroll(window);
  };
  function Back() {
    const navigate = useNavigate();
    return (
      <button type="button" onClick={() => void navigate(-1)}>
        Wstecz
      </button>
    );
  }
  /** As App has it: the routes are given their location, the kind of move is read above them. */
  function Site() {
    const location = useLocation();
    return (
      <HistoryMove value={useNavigationType() === 'POP'}>
        <RouteEffects />
        <div className="site-shell">
          <Link to="/lobbies">Lobby z paska</Link>
          <Link to="/profile">Profil</Link>
          <Back />
          <main id="main" tabIndex={-1}>
            <Routes location={location}>
              <Route element={<LobbyShowcase />}>
                <Route path="/lobbies" element={<p>Lista</p>} />
                <Route path="/lobbies/new" element={<p>Formularz</p>} />
                <Route path="/lobbies/join" element={<p>Kod</p>} />
              </Route>
              <Route path="/profile" element={<p>Dane profilu</p>} />
            </Routes>
          </main>
        </div>
      </HistoryMove>
    );
  }
  const open = (entries = ['/lobbies']) => {
    vi.stubGlobal('fetch', vi.fn());
    // The page goes where it is sent, and says so, as a browser does.
    vi.stubGlobal(
      'scrollTo',
      vi.fn(({ top }: { top: number }) => scrollTo(top)),
    );
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        return this.classList.contains('showcase-panel')
          ? DOMRect.fromRect({ y: panelTop - window.scrollY, height: 500 })
          : new DOMRect();
      },
    );
    place(0);
    const view = render(
      <MemoryRouter initialEntries={entries}>
        <Site />
      </MemoryRouter>,
    );
    const shell = view.container.querySelector<HTMLElement>('.site-shell')!;
    return {
      ...view,
      room: () => shell.style.getPropertyValue('--held-scroll'),
    };
  };
  const tab = (name: string) =>
    screen
      .getByRole('navigation', { name: 'Lobby' })
      .querySelector<HTMLElement>(`a[href="${name}"]`)!;
  const sentTo = () =>
    vi
      .mocked(window.scrollTo)
      .mock.calls.map(([to]) => (to as unknown as { top: number }).top);

  it('keeps the page where it was scrolled, however short the page picked is', () => {
    const { room } = open();
    expect(room()).toBe('');
    scrollTo(240);
    vi.mocked(window.scrollTo).mockClear();
    // A shorter page: the browser cuts the scroll as it lays it out, without a word.
    place(0);
    fireEvent.click(tab('/lobbies/join'));
    expect(screen.getByText('Kod')).toBeVisible();
    // Long enough for where it stood, and put back there.
    expect(room()).toBe('240px');
    expect(sentTo()).toEqual([240]);
    expect(window.scrollY).toBe(240);

    // Scrolled back up, the room it no longer needs goes, never the other way.
    scrollTo(90);
    expect(room()).toBe('90px');
    scrollTo(150);
    expect(room()).toBe('90px');
    scrollTo(0);
    expect(room()).toBe('');
  });

  it('ends the page where it will end while the panel shrinks to a shorter one', () => {
    const { container } = open();
    const shell = container.querySelector<HTMLElement>('.site-shell')!;
    const panel = container.querySelector('.showcase-panel')!;
    let tall = 900;
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(
      function (this: Element) {
        return this === panel
          ? DOMRect.fromRect({ y: panelTop, height: tall })
          : new DOMRect();
      },
    );
    vi.spyOn(shell, 'offsetHeight', 'get').mockImplementation(() => tall + 700);
    const played: { finish(): void }[] = [];
    Element.prototype.animate = function (this: Element) {
      const motion = {
        playState: 'running',
        cancel() {
          motion.playState = 'idle';
        },
        finish() {
          motion.playState = 'finished';
          motion.onfinish?.();
        },
        onfinish: undefined as (() => void) | undefined,
      };
      if (this === panel) played.push(motion);
      return motion as unknown as Animation;
    };
    try {
      // The form is tall; from it to the short code.
      fireEvent.click(tab('/lobbies/new'));
      played.at(-1)!.finish();
      tall = 300;
      fireEvent.click(tab('/lobbies/join'));
      expect(shell.style.maxHeight).toBe('1000px');
      played.at(-1)!.finish();
      expect(shell.style.maxHeight).toBe('');
      expect(shell.style.overflowY).toBe('');
      // Growing, it has nothing to hold back.
      tall = 900;
      fireEvent.click(tab('/lobbies'));
      expect(shell.style.maxHeight).toBe('');
    } finally {
      delete (Element.prototype as { animate?: unknown }).animate;
    }
  });

  it('leaves no room behind on the way out of the section', () => {
    const { room } = open();
    scrollTo(120);
    fireEvent.click(tab('/lobbies/new'));
    expect(room()).toBe('120px');
    // The frame stays, the section goes.
    fireEvent.click(screen.getByRole('link', { name: 'Profil' }));
    expect(screen.getByText('Dane profilu')).toBeVisible();
    expect(room()).toBe('');
  });

  it('opens from the top by any other link, with no room kept', () => {
    const { room } = open(['/lobbies/join']);
    scrollTo(200);
    fireEvent.click(tab('/lobbies/new'));
    expect(room()).toBe('200px');
    vi.mocked(window.scrollTo).mockClear();
    fireEvent.click(screen.getByRole('link', { name: 'Lobby z paska' }));
    expect(screen.getByText('Lista')).toBeVisible();
    expect(room()).toBe('');
    expect(sentTo()).toEqual([0]);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('keeps the place on the way back in history too, the focus on the page', () => {
    // Come to by a link from elsewhere, so nothing in its history entry says "from the switch".
    const { room } = open(['/lobbies', '/lobbies/join']);
    scrollTo(180);
    vi.mocked(window.scrollTo).mockClear();
    const back = screen.getByRole('button', { name: 'Wstecz' });
    back.focus();
    fireEvent.click(back);
    expect(screen.getByText('Lista')).toBeVisible();
    expect(room()).toBe('180px');
    expect(sentTo()).toEqual([]);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('never holds the page further down than its panel begins', () => {
    // Far down a long page, then back to a short one: it would be out of sight above the window.
    const { room } = open(['/lobbies/join', '/lobbies']);
    scrollTo(900);
    vi.mocked(window.scrollTo).mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Wstecz' }));
    expect(screen.getByText('Kod')).toBeVisible();
    expect(room()).toBe(`${panelTop}px`);
    expect(sentTo()).toEqual([panelTop]);
  });

  it('lets what is taken off a held page go without the page pulling back', () => {
    open();
    const page = document.documentElement;
    // The test page has no notion of which element scrolls.
    Object.defineProperty(document, 'scrollingElement', {
      configurable: true,
      value: page,
    });
    const sizes = (scrollHeight: number, scrollTop: number) => {
      for (const [name, value] of Object.entries({
        scrollHeight,
        clientHeight: 800,
        scrollTop,
      }))
        Object.defineProperty(page, name, { configurable: true, value });
    };
    // Not held: scrolled to its end, the page pulls back by all that goes.
    sizes(1400, 600);
    expect(pullBackOf(100)).toBe(100);
    // Held by 300 px over the window, and only 50 px longer than that by itself.
    scrollTo(300);
    fireEvent.click(tab('/lobbies/join'));
    sizes(1150, 350);
    expect(pullBackOf(100)).toBe(50);
    sizes(1100, 300);
    expect(pullBackOf(100)).toBe(0);
    for (const name of ['scrollHeight', 'clientHeight', 'scrollTop'])
      Reflect.deleteProperty(page, name);
    Reflect.deleteProperty(document, 'scrollingElement');
  });
});

describe('the focus on a page of another switch', () => {
  it('stays on the page when a document picked in its switch is opened anew', () => {
    vi.stubGlobal('scrollTo', vi.fn());
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/regulamin', state: { fromSwitch: true } },
        ]}
      >
        <RouteEffects />
        <main id="main" tabIndex={-1}>
          <nav className="showcase-switch">
            <a href="/regulamin" aria-current="page">
              Regulamin
            </a>
          </nav>
        </main>
      </MemoryRouter>,
    );
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

describe('the list of „Moje lobby” got ready ahead', () => {
  const answers = (list: LobbySummary[]) => {
    const fetch = vi.fn(async (path: string) => {
      if (path === '/api/lobbies') return json(list);
      const found = list.find(({ id }) => path === `/api/lobbies/${id}`);
      return found
        ? json(lobby(found.id, found.status))
        : json({ code: 'NOT_FOUND' }, 404);
    });
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };
  const signIn = (id: number) => {
    const user = { id };
    vi.spyOn(session, 'getCurrentUser').mockReturnValue(user as never);
    vi.spyOn(session, 'getSnapshot').mockReturnValue({
      status: 'authenticated',
      user,
    } as never);
  };
  const page = () =>
    render(
      <MemoryRouter initialEntries={['/lobbies']}>
        <MyLobbiesPage />
      </MemoryRouter>,
    );

  it('is on the page from its first picture, and the page still asks for its own', async () => {
    signIn(41);
    const fetch = answers([row(1), row(2)]);
    await warmLobbies(41);
    expect(asked(fetch, '/api/lobbies')).toBe(1);
    // The page's own list does not come: what it shows is the one got ready.
    fetch.mockImplementation(() => new Promise<Response>(() => {}));
    page();
    expect(screen.getByRole('link', { name: /Sesja 2/ })).toBeVisible();
    await waitFor(() => expect(asked(fetch, '/api/lobbies')).toBe(2));
  });

  it('is not for a visitor, nor for another account', async () => {
    answers([row(1)]);
    await warmLobbies(42);
    expect(knownLobbies(42)).toHaveLength(1);
    expect(knownLobbies(null)).toBeUndefined();
    expect(knownLobbies(43)).toBeUndefined();
  });

  it('says nothing of a failure and keeps nothing: the page asks by itself', async () => {
    signIn(44);
    const fetch = vi.fn(async () => json({ code: 'INTERNAL_ERROR' }, 500));
    vi.stubGlobal('fetch', fetch);
    await expect(warmLobbies(44)).resolves.toBeUndefined();
    expect(knownLobbies(44)).toBeUndefined();
    const before = asked(fetch, '/api/lobbies');
    page();
    await waitFor(() =>
      expect(asked(fetch, '/api/lobbies')).toBeGreaterThan(before),
    );
  });

  it('asked for as the site opens, is the page’s own first answer: asked for once', async () => {
    signIn(46);
    const fetch = answers([row(11), row(12)]);
    askForLobbiesEarly();
    page();
    expect(await screen.findByRole('link', { name: /Sesja 12/ })).toBeVisible();
    await act(() => new Promise((go) => setTimeout(go, 20)));
    expect(asked(fetch, '/api/lobbies')).toBe(1);
    expect(asked(fetch, '/api/lobbies/11')).toBe(1);
    expect(takeLobbiesEarly()).toBeUndefined();
  });

  it('asked for as the site opens, sends nothing for a visitor', async () => {
    vi.mocked(session.getAccessToken).mockReturnValue(null);
    vi.stubGlobal('fetch', vi.fn());
    askForLobbiesEarly();
    await act(() => new Promise((go) => setTimeout(go, 10)));
    expect(takeLobbiesEarly()).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('asked for as the site opens, is dropped when the session ends', async () => {
    answers([row(13)]);
    let ended = () => {};
    vi.spyOn(session, 'subscribe').mockImplementation((listener) => {
      ended = listener;
      return () => {};
    });
    askForLobbiesEarly();
    await act(() => new Promise((go) => setTimeout(go, 10)));
    // Somebody else may sign in next: the list is not theirs.
    vi.spyOn(session, 'getSnapshot').mockReturnValue({
      status: 'anonymous',
    } as never);
    ended();
    expect(takeLobbiesEarly()).toBeUndefined();
  });

  it('hears of the tests run elsewhere, though the list itself says the same', async () => {
    signIn(46);
    let requested = false;
    let state = 'RUNNING';
    const own = { ...row(8), role: 'HOST' };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path === '/api/lobbies') return json([own]);
        if (path === '/api/lobbies/8')
          return json({
            ...lobby(8),
            ...own,
            evaluationRequested: requested,
            members: [
              { userId: 2, role: 'PARTICIPANT', displayName: 'Anna Nowak' },
            ],
            tasks: [
              { taskId: 8, title: 'Zadanie', position: 0, submitted: false },
            ],
            participantProgress: [
              {
                userId: 2,
                emailId: 'p2',
                studentNumber: '100001',
                tasks: { 8: 'SUBMITTED' },
              },
            ],
          });
        if (path === '/api/lobbies/8/grades')
          return json([
            {
              submissionId: 9,
              grade: {
                state,
                result: {
                  status: 'ACCEPTED',
                  publicTests: { passed: 1, total: 1 },
                  hiddenTests: { passed: 2, total: 2 },
                },
              },
            },
          ]);
        if (path === '/api/lobbies/8/speed-rankings') return json([]);
        return json({ code: 'NOT_FOUND' }, 404);
      }),
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      page();
      expect(await screen.findByText('Uruchom testy')).toBeVisible();
      requested = true;
      await act(() => vi.advanceTimersByTimeAsync(61_000));
      // Nothing to share yet: the tests go on.
      expect(await screen.findByText('Testy trwają')).toBeVisible();
      state = 'FINISHED';
      await act(() => vi.advanceTimersByTimeAsync(61_000));
      expect(await screen.findByText('Udostępnij wyniki')).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it('asks for the result of a row once, though the list and the row both want to know', async () => {
    signIn(45);
    const shared = { ...row(7), role: 'PARTICIPANT', resultsPublished: true };
    const fetch = vi.fn(async (path: string) => {
      if (path === '/api/lobbies') return json([shared]);
      // Slower than the list waits for its rows: the row then asks by itself.
      await new Promise((go) => setTimeout(go, 260));
      if (path === '/api/lobbies/7')
        return json({
          ...lobby(7),
          ...shared,
          tasks: [
            {
              taskId: 8,
              title: 'Zadanie',
              position: 0,
              submitted: true,
              ownSubmissionId: 9,
            },
          ],
        });
      if (path === '/api/lobbies/7/speed-rankings') return json([]);
      if (path.endsWith('/grading'))
        return json({
          state: 'FINISHED',
          result: {
            status: 'ACCEPTED',
            publicTests: { passed: 1, total: 1 },
            hiddenTests: { passed: 2, total: 2 },
          },
        });
      return json({ code: 'NOT_FOUND' }, 404);
    });
    vi.stubGlobal('fetch', fetch);
    page();
    expect(await screen.findByRole('link', { name: /Sesja 7/ })).toBeVisible();
    const rankings = '/api/lobbies/7/speed-rankings';
    await waitFor(() => expect(asked(fetch, rankings)).toBe(1));
    await act(() => new Promise((go) => setTimeout(go, 600)));
    expect(asked(fetch, rankings)).toBe(1);
  });
});

describe('the list asked for on the way back from a lobby', () => {
  /** A list request that answers only when told to. */
  const held = () => {
    let answer = () => {};
    const fetch = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          answer = () => resolve(json([row(5), row(6)]));
        }),
    );
    vi.stubGlobal('fetch', fetch);
    return { fetch, answer: () => answer() };
  };
  const settledAfter = async (work: Promise<unknown>, ms: number) => {
    let done = false;
    void work.then(() => {
      done = true;
    });
    await new Promise((go) => setTimeout(go, ms));
    return done;
  };

  it('is not waited for when the row already says what the lobby does', async () => {
    const { fetch, answer } = held();
    rememberLobbies(51, [row(5)]);
    const back = fetchLobbiesAhead(51, 5, {
      status: 'FINISHED',
      resultsPublished: false,
    });
    expect(await settledAfter(back, 20)).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
    answer();
  });

  it('is waited for a moment only when the row says something else', async () => {
    const { answer } = held();
    rememberLobbies(53, [row(5, 'ACTIVE')]);
    const back = fetchLobbiesAhead(53, 5, {
      status: 'FINISHED',
      resultsPublished: false,
    });
    expect(await settledAfter(back, 20)).toBe(false);
    expect(await settledAfter(back, 260)).toBe(true);
    answer();
  });

  it('is waited for whole when the list does not have the lobby yet', async () => {
    const { answer } = held();
    rememberLobbies(52, [row(5)]);
    const back = fetchLobbiesAhead(52, 6);
    // Longer than the moment a known row is waited for.
    expect(await settledAfter(back, 300)).toBe(false);
    answer();
    await back;
  });
});
