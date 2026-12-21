import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { lobbyApi } from '../src/features/lobby/lobbyApi';
import {
  fetchLobbyAhead,
  lobbyAnew,
  takeLobbyAhead,
} from '../src/features/lobby/reviewAhead';
import {
  lobbyDraftKey,
  writeWizardDraft,
  type WizardDraft,
} from '../src/features/lobby/wizardDraft';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

it('has the lobby as it is after a change, not as it was fetched a moment before', async () => {
  const details = vi
    .spyOn(lobbyApi, 'details')
    .mockResolvedValueOnce({ id: 7, status: 'WAITING' } as never)
    .mockResolvedValueOnce({ id: 7, status: 'ACTIVE' } as never);
  await fetchLobbyAhead(7);
  await lobbyAnew(7);
  expect(details).toHaveBeenCalledTimes(2);
  await expect(takeLobbyAhead(7)).resolves.toMatchObject({ status: 'ACTIVE' });
});

it('does not keep the button busy for an answer that does not come', async () => {
  vi.spyOn(lobbyApi, 'details').mockReturnValue(new Promise(() => {}));
  const rested = lobbyAnew(8);
  await vi.advanceTimersByTimeAsync(3000);
  await expect(rested).resolves.toBe(true);
});

const draft = {
  form: 1,
  step: 'session',
  visited: [],
  name: 'Kolokwium',
  seats: '20',
  minutes: '60',
  title: '',
  overview: '',
  sections: {},
  files: [],
  references: [],
  start: 'blank',
  source: 'saved',
  selected: [5],
} as unknown as WizardDraft;

it('goes on with the lobby last begun from a saved task, for its author only', () => {
  const fromTask = lobbyDraftKey(3, 5);
  expect(lobbyDraftKey(3)).not.toBe(fromTask);
  writeWizardDraft(fromTask, draft);
  expect(lobbyDraftKey(3)).toBe(fromTask);
  expect(lobbyDraftKey(4)).not.toBe(fromTask);
  // A lobby of its own left unfinished goes first.
  const own = lobbyDraftKey(9);
  writeWizardDraft(own, { ...draft, selected: [] });
  writeWizardDraft(lobbyDraftKey(9, 5), draft);
  expect(lobbyDraftKey(9)).toBe(own);
});
