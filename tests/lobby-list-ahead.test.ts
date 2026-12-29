import { expect, it } from 'vitest';
import type { LobbySummary } from '../src/features/lobby/lobbyApi';
import { askedAnew } from '../src/features/lobby/lobbyAhead';

it('asks about every lobby waiting to be started in turn, and the running ones each time', () => {
  const list = Array.from(
    { length: 20 },
    (_, index) =>
      ({
        id: 100 - index,
        status: index === 3 ? 'ACTIVE' : 'WAITING',
      }) as LobbySummary,
  );
  const seen = new Set<number>();
  for (let reading = 0; reading < 4; reading++) {
    const asked = askedAnew(list, reading).map(({ id }) => id);
    expect(asked).toContain(97);
    expect(asked.slice(0, 3)).toEqual([100, 99, 98]);
    expect(asked.length).toBeLessThanOrEqual(11);
    asked.forEach((id) => seen.add(id));
  }
  expect(seen.size).toBe(askedAnew(list.slice(0, 11), 0).length + 9);
});

it('asks once for the grades and rankings that both a row and the lobby’s page need', async () => {
  const { vi } = await import('vitest');
  const { lobbyApi } = await import('../src/features/lobby/lobbyApi');
  const { fetchRoomAhead, gradesAhead, rankingsAhead } =
    await import('../src/features/lobby/reviewAhead');
  const grades = vi.spyOn(lobbyApi, 'lobbyGrades').mockResolvedValue([]);
  const rankings = vi.spyOn(lobbyApi, 'speedRankings').mockResolvedValue([]);
  vi.spyOn(lobbyApi, 'submissions').mockResolvedValue([]);
  vi.spyOn(lobbyApi, 'details').mockResolvedValue({ id: 7 } as never);
  try {
    // The row asks whether the tests still run; the page's results are got ready a moment later.
    await Promise.all([gradesAhead(7), rankingsAhead(7)]);
    await Promise.all(
      [
        fetchRoomAhead({
          id: 7,
          status: 'FINISHED',
          role: 'HOST',
          resultsPublished: false,
        } as LobbySummary),
      ].flat(),
    );
    expect(grades).toHaveBeenCalledTimes(1);
    expect(rankings).toHaveBeenCalledTimes(1);
    // Another lobby is another question.
    await gradesAhead(8);
    expect(grades).toHaveBeenCalledTimes(2);
  } finally {
    vi.restoreAllMocks();
  }
});
