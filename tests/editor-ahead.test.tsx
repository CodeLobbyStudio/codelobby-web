import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askForWhatThePageNeeds } from '../src/app/openedOn';
import { session } from '../src/features/auth/session';
import {
  listPlace,
  rememberListPlace,
  takeLobbiesEarly,
} from '../src/features/lobby/lobbyAhead';
import { lobbyApi, type Workspace } from '../src/features/lobby/lobbyApi';
import { LobbyPage } from '../src/features/lobby/LobbyPage';
import { aheadOf } from '../src/features/lobby/reviewAhead';
import {
  unchangedAsBefore,
  useLobbyResource,
} from '../src/features/lobby/useLobbyRequest';
import {
  fetchWorkspaceAhead,
  lobbyWorkspaceModule,
  noteSaving,
  peekWorkspaceAhead,
  takeWorkspaceAhead,
  workspaceOnceSaved,
} from '../src/features/lobby/workspaceAhead';
import { arrivalOf, noteArrival } from '../src/features/workspace/arrival';
import { editorCode } from '../src/features/workspace/editorCode';
import { editorCodeAhead } from '../src/features/workspace/editorCodeAhead';
import {
  javaEditorModule,
  loadJavaEditor,
} from '../src/features/workspace/javaEditorAhead';
import { JavaEditorWhenHere } from '../src/features/workspace/JavaEditorWhenHere';
import { useRemainingSeconds } from '../src/features/workspace/useServerDraft';
import { whenIdle, whenSettled } from '../src/features/workspace/whenIdle';

vi.mock('../src/features/workspace/editorCode', () => ({
  editorCode: vi.fn(() => Promise.resolve()),
}));
vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: ({ file }: { file?: { path: string } }) => (
    <textarea aria-label={file?.path ?? 'kod'} readOnly />
  ),
}));
vi.mock('../src/features/lobby/LobbyWorkspacePage', () => ({
  default: () => <h1>Edytor zadania</h1>,
}));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const workspace = {
  taskId: 8,
  taskVersionId: 'v1',
  title: 'Policz samogłoski',
  description: '',
  language: 'JAVA',
  files: [{ path: 'src/Solution.java', type: 'EDITABLE', content: '' }],
  publicTests: [],
  canSubmit: true,
  draftRevision: 0,
};

const room = {
  id: 17,
  name: 'Java',
  joinCode: 'ABCD1234',
  status: 'ACTIVE',
  role: 'PARTICIPANT',
  maxParticipants: 2,
  durationMinutes: 30,
  endsAt: null,
  allowedLanguages: ['JAVA'],
  members: [{ userId: 1, role: 'HOST' }],
  tasks: [{ taskId: 8, title: 'Policz samogłoski', position: 0 }],
};

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.classList.remove('page-transition');
});

// First in the file: nothing has asked for the editor yet (the pages that show one now bring it).
describe('the code editor in a form that does not wait for it', () => {
  it('is an empty box of the editor until its code has come, asked for again when it did not', async () => {
    expect(javaEditorModule).toBeUndefined();
    // The connection drops as the code is asked for.
    vi.mocked(editorCode).mockRejectedValueOnce(new TypeError('offline'));
    const { container } = render(
      <JavaEditorWhenHere
        file={{ path: 'src/Solution.java', role: 'EDITABLE' }}
        files={[]}
        onChange={() => {}}
      />,
    );
    const box = container.querySelector('.workspace-editor')!;
    expect(box).toBeEmptyDOMElement();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    // The box says what it waits for, and stays the editor's own box.
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Nie udało się wczytać edytora kodu.',
    );
    expect(javaEditorModule).toBeUndefined();
    // Back on the network: asked for again at once, and drawn the moment it is here.
    fireEvent(window, new Event('online'));
    expect(
      await screen.findByRole('textbox', { name: 'src/Solution.java' }),
    ).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(javaEditorModule).toBeDefined();
    await expect(loadJavaEditor()).resolves.toBe(javaEditorModule);
  });
});

describe('what the page the site is opened on needs', () => {
  const opened = (status: 'initializing' | 'anonymous') => {
    vi.spyOn(session, 'restoreEarly').mockResolvedValue(undefined);
    vi.spyOn(session, 'getSnapshot').mockReturnValue({ status } as never);
    const fetch = vi.fn(async (path: string) =>
      path.includes('/workspace') ? json(workspace) : json([]),
    );
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  it('is asked for beside the question who is signed in: the task of an editor, the list of „Moje lobby”', async () => {
    const fetch = opened('initializing');
    const task = vi.spyOn(lobbyApi, 'workspace');
    // Another task than the tests above have fetched: those are still kept for a moment.
    askForWhatThePageNeeds('/lobbies/27/tasks/9/');
    expect(session.restoreEarly).toHaveBeenCalledTimes(1);
    await act(() => new Promise((go) => setTimeout(go, 10)));
    expect(task).toHaveBeenCalledWith(27, 9, expect.anything());
    expect(peekWorkspaceAhead(27, 9)?.title).toBe('Policz samogłoski');

    askForWhatThePageNeeds('/lobbies');
    await expect(takeLobbiesEarly()).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledWith('/api/lobbies', expect.anything());
  });

  it('is nothing for a visitor: they are only sent to sign in', async () => {
    const fetch = opened('anonymous');
    const task = vi.spyOn(lobbyApi, 'workspace');
    askForWhatThePageNeeds('/lobbies/17/tasks/8');
    askForWhatThePageNeeds('/lobbies');
    askForWhatThePageNeeds('/lobbies/new');
    await act(() => new Promise((go) => setTimeout(go, 10)));
    expect(session.restoreEarly).toHaveBeenCalledTimes(3);
    expect(task).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(takeLobbiesEarly()).toBeUndefined();
  });

  it('is nothing more on a page that needs nothing', () => {
    const fetch = opened('initializing');
    askForWhatThePageNeeds('/');
    askForWhatThePageNeeds('/profile');
    expect(session.restoreEarly).toHaveBeenCalledTimes(2);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('what was fetched ahead', () => {
  it('can be looked at once it has come, without being taken', async () => {
    const kept = aheadOf<{ name: string }>(4000);
    const answer = { name: 'lobby' };
    const asked = kept.fetch(1, () => Promise.resolve(answer));
    // Still on its way: nothing to look at.
    expect(kept.peek(1)).toBeUndefined();
    await asked;
    expect(kept.peek(1)).toBe(answer);
    expect(kept.peek(1)).toBe(answer);
    expect(kept.peek(2)).toBeUndefined();
    // The page then takes the very same answer.
    await expect(kept.take(1)).resolves.toBe(answer);
  });

  it('counts its moment from when it came, and is not asked for twice while on its way', async () => {
    vi.useFakeTimers();
    const kept = aheadOf<string>(4000);
    let answer: (text: string) => void = () => {};
    const load = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          answer = resolve;
        }),
    );
    const asked = kept.fetch(1, load);
    // A slow connection: nine seconds on its way. Still the same asking, for whoever wants it.
    await vi.advanceTimersByTimeAsync(9000);
    expect(kept.fetch(1, load)).toBe(asked);
    expect(load).toHaveBeenCalledTimes(1);
    answer('lobby');
    await vi.advanceTimersByTimeAsync(10);
    // Come only now: usable for its moment from now on.
    await vi.advanceTimersByTimeAsync(3000);
    expect(kept.peek(1)).toBe('lobby');
    expect(kept.fetch(1, load)).toBe(asked);
    await vi.advanceTimersByTimeAsync(6000);
    expect(kept.peek(1)).toBeUndefined();
    expect(kept.take(1)).toBeUndefined();
  });

  it('is gone at once when what it holds has been changed from here', async () => {
    const kept = aheadOf<string>(4000);
    await kept.fetch(1, () => Promise.resolve('before the hand-in'));
    expect(kept.peek(1)).toBe('before the hand-in');
    kept.drop(1);
    expect(kept.peek(1)).toBeUndefined();
    expect(kept.take(1)).toBeUndefined();
  });

  it('is not kept when it failed', async () => {
    const kept = aheadOf<string>(4000);
    await kept
      .fetch(1, () => Promise.reject(new Error('offline')))
      .catch(() => {});
    expect(kept.peek(1)).toBeUndefined();
    expect(kept.take(1)).toBeUndefined();
  });

  it('stands in a page from its first render, and the same answer read again changes nothing', async () => {
    const first = { status: 'ACTIVE' };
    const read = vi.fn(
      unchangedAsBefore(async () => ({ status: 'ACTIVE' }), first),
    );
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useLobbyResource(
        read,
        undefined,
        undefined,
        undefined,
        undefined,
        first,
      );
    });
    expect(result.current.data).toBe(first);
    await act(() => new Promise((go) => setTimeout(go, 10)));
    expect(read).toHaveBeenCalled();
    // The same words from the server: the very same object, so nothing is drawn anew.
    expect(result.current.data).toBe(first);
    expect(renders).toBeLessThanOrEqual(2);
  });
});

describe('a task opened from the room of its lobby', () => {
  const stubServer = () => {
    const fetch = vi.fn(async (path: string) =>
      path.includes('/workspace')
        ? json(workspace)
        : path === '/api/lobbies/17'
          ? json(room)
          : json({ code: 'NOT_FOUND' }, 404),
    );
    vi.stubGlobal('fetch', fetch);
    return {
      fetch,
      tasksAsked: () =>
        fetch.mock.calls.filter(([path]) => String(path).includes('/workspace'))
          .length,
    };
  };

  it('is kept apart by its lobby, looked at when it has come and taken once', async () => {
    const { tasksAsked } = stubServer();
    await fetchWorkspaceAhead(17, 8);
    expect(lobbyWorkspaceModule).toBeDefined();
    expect(tasksAsked()).toBe(1);
    const ahead = peekWorkspaceAhead(17, 8);
    expect(ahead?.title).toBe('Policz samogłoski');
    // Another task, or the same in another lobby, is another thing.
    expect(peekWorkspaceAhead(17, 9)).toBeUndefined();
    expect(peekWorkspaceAhead(18, 8)).toBeUndefined();
    await expect(takeWorkspaceAhead(17, 8)).resolves.toBe(ahead);
    // When it came is known: the session's clock counts from then.
    expect(arrivalOf(ahead!)).toBeTypeOf('number');
  });

  it('waits for the saves of its text still on their way, the one sent on leaving too', async () => {
    const { tasksAsked } = stubServer();
    let firstSaved = () => {};
    let lastSaved = () => {};
    const first = new Promise<void>((resolve) => {
      firstSaved = resolve;
    });
    noteSaving(31, 8, first);
    // As the editor is left: the last words go out once the save before them is there.
    void first.then(() => {
      noteSaving(
        31,
        8,
        new Promise<void>((resolve) => {
          lastSaved = resolve;
        }),
      );
    });
    const task = workspaceOnceSaved(31, 8, new AbortController().signal);
    await new Promise((go) => setTimeout(go, 20));
    expect(tasksAsked()).toBe(0);
    firstSaved();
    await new Promise((go) => setTimeout(go, 20));
    expect(tasksAsked()).toBe(0);
    lastSaved();
    await expect(task).resolves.toMatchObject({ title: 'Policz samogłoski' });
    expect(tasksAsked()).toBe(1);
    // With nothing on its way it is asked for at once; another task never waits for this one's.
    noteSaving(31, 8, new Promise(() => {}));
    await workspaceOnceSaved(31, 9, new AbortController().signal);
    expect(tasksAsked()).toBe(2);
  });

  it('is not opened here by a click into a new tab: resting on its link stays silent after it', async () => {
    const { tasksAsked } = stubServer();
    render(
      <MemoryRouter initialEntries={['/lobbies/17']}>
        <Routes>
          <Route path="/lobbies/:lobbyId" element={<LobbyPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const link = await screen.findByRole('link', {
      name: /Policz samogłoski.*Otwórz edytor/,
    });
    // Kept from opening a tab in the test page; the browser would open one.
    link.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(link, { ctrlKey: true });
    const user = userEvent.setup();
    await user.unhover(link);
    await user.hover(link);
    fireEvent.focus(link);
    await act(() => new Promise((go) => setTimeout(go, 150)));
    expect(tasksAsked()).toBe(0);
  });

  it('is asked of the server only at the click: resting on its link tells nobody it was opened', async () => {
    // A lobby's room is seen only signed in; for anyone else the link would lead to that first.
    vi.spyOn(session, 'getSnapshot').mockReturnValue({
      status: 'authenticated',
      user: { id: 1 },
    } as never);
    const { tasksAsked } = stubServer();
    render(
      <MemoryRouter initialEntries={['/lobbies/17']}>
        <Routes>
          <Route path="/lobbies/:lobbyId" element={<LobbyPage />} />
          <Route
            path="/lobbies/:lobbyId/tasks/:taskId"
            element={<h1>Edytor zadania</h1>}
          />
        </Routes>
      </MemoryRouter>,
    );
    const link = await screen.findByRole('link', {
      name: /Policz samogłoski.*Otwórz edytor/,
    });
    const user = userEvent.setup();
    await user.hover(link);
    fireEvent.focus(link);
    await act(() => new Promise((go) => setTimeout(go, 150)));
    expect(tasksAsked()).toBe(0);
    await user.click(link);
    expect(
      await screen.findByRole('heading', { name: 'Edytor zadania' }),
    ).toBeVisible();
    expect(tasksAsked()).toBe(1);
  });
});

describe("the session's clock", () => {
  it('counts from when the answer came, not from when its page was made', () => {
    vi.useFakeTimers();
    const serverNow = Date.parse('2026-12-24T10:00:00Z');
    const endsAt = serverNow + 60_000;
    const answer = noteArrival({ endsAt, serverNow } as Workspace);
    // The page comes four seconds after the answer (its code was still on its way).
    vi.advanceTimersByTime(4000);
    const late = renderHook(() =>
      useRemainingSeconds(endsAt, serverNow, arrivalOf(answer)),
    );
    expect(late.result.current).toBe(56);
    // Without knowing when it came, the time is taken as told now.
    const unaware = renderHook(() => useRemainingSeconds(endsAt, serverNow));
    expect(unaware.result.current).toBe(60);
  });
});

describe('work for a free moment', () => {
  const idle = () => {
    const calls: IdleRequestCallback[] = [];
    vi.stubGlobal('requestIdleCallback', (run: IdleRequestCallback) => {
      calls.push(run);
      return calls.length;
    });
    vi.stubGlobal('cancelIdleCallback', () => {});
    /** The browser's next free moment, with so much of it left. */
    return (left: number, didTimeout = false) =>
      calls.shift()?.({ didTimeout, timeRemaining: () => left });
  };

  it('is not done in the gap between two frames of something moving', () => {
    const moment = idle();
    const work = vi.fn();
    whenIdle(work);
    moment(4);
    expect(work).not.toHaveBeenCalled();
    moment(3);
    expect(work).not.toHaveBeenCalled();
    moment(48);
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('is done at last when no free moment comes in time', () => {
    const moment = idle();
    const work = vi.fn();
    whenIdle(work);
    moment(2, true);
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('waits out a change of page, however long', () => {
    vi.useFakeTimers();
    const moment = idle();
    const work = vi.fn();
    document.documentElement.classList.add('page-transition');
    whenIdle(work);
    moment(50, true);
    expect(work).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    moment(50, true);
    expect(work).not.toHaveBeenCalled();
    document.documentElement.classList.remove('page-transition');
    vi.advanceTimersByTime(200);
    moment(50);
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('is put off longer by a key than by a click: a pause between words is not a free moment', () => {
    vi.useFakeTimers();
    const moment = idle();
    // The clock starts anew here: what an earlier test did with the mouse is not in its future.
    fireEvent.pointerMove(window);
    const afterClick = vi.fn();
    whenSettled(afterClick, 0);
    fireEvent.pointerDown(window);
    vi.advanceTimersByTime(700);
    moment(50);
    expect(afterClick).toHaveBeenCalledTimes(1);

    const afterMove = vi.fn();
    whenSettled(afterMove, 0);
    fireEvent.pointerMove(window);
    vi.advanceTimersByTime(200);
    moment(50);
    expect(afterMove).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    moment(50);
    expect(afterMove).toHaveBeenCalledTimes(1);

    // A mouse that never rests is not waited for without end.
    const inTheEnd = vi.fn();
    whenSettled(inTheEnd, 0);
    for (let passed = 0; passed < 4400; passed += 100) {
      fireEvent.pointerMove(window);
      vi.advanceTimersByTime(100);
    }
    moment(50);
    expect(inTheEnd).toHaveBeenCalledTimes(1);

    const afterKey = vi.fn();
    whenSettled(afterKey, 0);
    fireEvent.keyDown(window, { key: 'a' });
    vi.advanceTimersByTime(700);
    moment(50);
    expect(afterKey).not.toHaveBeenCalled();
    vi.advanceTimersByTime(900);
    moment(50);
    expect(afterKey).toHaveBeenCalledTimes(1);
  });
});

describe('where „Moje lobby” was left', () => {
  it('is known for the lobby opened from it, once', () => {
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: 640,
    });
    rememberListPlace(23, true);
    expect(listPlace(24)).toBeUndefined();
    expect(listPlace(undefined)).toBeUndefined();
    expect(listPlace(23)).toEqual({ lobby: 23, top: 640, all: true });
    // Taken for good by the list that stands there again.
    expect(listPlace(23, true)).toEqual({ lobby: 23, top: 640, all: true });
    expect(listPlace(23)).toBeUndefined();
    Reflect.deleteProperty(window, 'scrollY');
  });
});

describe('the editor’s code got ready ahead', () => {
  it('is fetched at once and run only when it is all here and the person is still', async () => {
    const page = document.createElement('meta');
    page.name = 'codelobby-editor';
    page.content = '/assets/look.css /assets/core.js /assets/editor.js';
    document.head.append(page);
    const relList = vi
      .spyOn(HTMLLinkElement.prototype, 'relList', 'get')
      .mockReturnValue({ supports: () => true } as never);
    vi.mocked(editorCode).mockClear();
    vi.useFakeTimers();
    let ended = false;
    void editorCodeAhead().then(() => {
      ended = true;
    });
    const links = [...document.head.querySelectorAll('link')];
    expect(links.map((link) => [link.rel, link.getAttribute('href')])).toEqual([
      ['preload', '/assets/look.css'],
      ['modulepreload', '/assets/core.js'],
      ['modulepreload', '/assets/editor.js'],
    ]);
    links[0]!.onload!(new Event('load'));
    links[1]!.onload!(new Event('load'));
    await vi.advanceTimersByTimeAsync(5000);
    expect(editorCode).not.toHaveBeenCalled();
    // The last file does not come: whoever needs it asks again. The page is being scrolled just then.
    fireEvent.wheel(window);
    links[2]!.onerror!(new Event('error'));
    await vi.advanceTimersByTimeAsync(400);
    fireEvent.scroll(document);
    await vi.advanceTimersByTimeAsync(400);
    expect(editorCode).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(editorCode).toHaveBeenCalledTimes(1);
    expect(ended).toBe(true);
    vi.useRealTimers();
    relList.mockRestore();
    for (const one of [page, ...links]) one.remove();
  });
});
