import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { betweenSections } from '../src/app/pageTransition';
import { session } from '../src/features/auth/session';
import { loadCreateLobbyPage } from '../src/features/lobby/createLobbyModule';
import { PagesAhead } from '../src/features/lobby/PagesAhead';
import { rememberLobbies } from '../src/features/lobby/lobbyAhead';
import type { LobbySummary } from '../src/features/lobby/lobbyApi';
import * as reviewAhead from '../src/features/lobby/reviewAhead';

vi.mock('../src/features/workspace/JavaEditor', () => ({
  JavaEditor: () => null,
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('draws the other two pages once, out of sight, asking nothing and keeping nothing', async () => {
  await loadCreateLobbyPage();
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('requestIdleCallback', (work: IdleRequestCallback) =>
    window.setTimeout(() =>
      work({ didTimeout: false, timeRemaining: () => 50 }),
    ),
  );
  vi.stubGlobal('cancelIdleCallback', (id: number) => window.clearTimeout(id));
  vi.spyOn(session, 'getSnapshot').mockReturnValue({
    status: 'authenticated',
    user: { id: 7, firstName: 'Ada', lastName: 'Nowak' },
  } as never);
  const kept = vi.spyOn(Storage.prototype, 'setItem');
  const laidOut: string[] = [];
  const append = document.body.append.bind(document.body);
  vi.spyOn(document.body, 'append').mockImplementation((...nodes) => {
    for (const node of nodes)
      if (node instanceof HTMLElement && node.matches('.lobby-showcase')) {
        expect(node.style.visibility).toBe('hidden');
        // Nobody's second field or title.
        expect(node.querySelector('[id], [name]')).toBeNull();
        laidOut.push(node.textContent ?? '');
      }
    append(...nodes);
  });
  const { container } = render(
    <MemoryRouter initialEntries={['/lobbies']}>
      <PagesAhead path="/lobbies" form user={7} />
    </MemoryRouter>,
  );
  const waitFor = async (pages: number) => {
    for (let tries = 0; tries < 60 && laidOut.length < pages; tries += 1)
      await act(() => new Promise((go) => setTimeout(go, 50)));
  };
  await waitFor(2);
  await act(() => new Promise((go) => setTimeout(go, 50)));
  expect(laidOut).toHaveLength(2);
  expect(laidOut[0]).toContain('Kod zaproszenia');
  expect(laidOut[1]).toContain('Nazwa');
  expect(container).toBeEmptyDOMElement();
  expect(document.querySelector('.lobby-showcase')).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
  expect(kept).not.toHaveBeenCalled();
});

it('gets one lobby of each kind on the list ready first, and gives up quietly on one that did not come', async () => {
  vi.stubGlobal('requestIdleCallback', (work: IdleRequestCallback) =>
    window.setTimeout(() =>
      work({ didTimeout: false, timeRemaining: () => 50 }),
    ),
  );
  vi.stubGlobal('cancelIdleCallback', (id: number) => window.clearTimeout(id));
  const row = (id: number, status: string) =>
    ({ id, name: `Grupa ${id}`, role: 'HOST', status }) as LobbySummary;
  rememberLobbies(9, [
    row(1, 'ACTIVE'),
    row(2, 'WAITING'),
    row(3, 'ACTIVE'),
    row(4, 'FINISHED'),
  ]);
  const asked = vi
    .spyOn(reviewAhead, 'fetchRoomAhead')
    .mockRejectedValue(new Error('nie ma sieci'));
  const { unmount } = render(
    <MemoryRouter initialEntries={['/lobbies']}>
      <PagesAhead path="/lobbies" form user={9} />
    </MemoryRouter>,
  );
  for (let tries = 0; tries < 60 && asked.mock.calls.length < 3; tries += 1)
    await act(() => new Promise((go) => setTimeout(go, 50)));
  await act(() => new Promise((go) => setTimeout(go, 200)));
  unmount();
  // One of each kind, none asked for twice.
  expect(asked.mock.calls.map(([item]) => item.id)).toEqual([1, 2, 4]);
});

it('knows the ways into the lobby section and the profile, and those within them', () => {
  expect(betweenSections('/lobbies', '/kontakt')).toBe(true);
  expect(betweenSections('/regulamin', '/lobbies/join')).toBe(true);
  expect(betweenSections('/profile', '/lobbies')).toBe(true);
  expect(betweenSections('/lobbies/new', '/lobbies')).toBe(false);
  expect(betweenSections('/profile/tasks', '/profile')).toBe(false);
  // The guides, the documents and „Kontakt” each by itself; within the first two their switch.
  expect(betweenSections('/kontakt', '/regulamin')).toBe(true);
  expect(betweenSections('/dla-prowadzacych', '/regulamin')).toBe(true);
  expect(betweenSections('/polityka-prywatnosci', '/regulamin')).toBe(false);
  expect(betweenSections('/dowod-uczciwosci', '/dla-prowadzacych')).toBe(false);
});
