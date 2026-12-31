import { afterEach, describe, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import {
  capacityApi,
  capacityNote,
  capacityScenarios,
  formatMinutes,
  gradingEstimate,
  lobbyEstimateText,
  polishCount,
  queueText,
  readCapacity,
  sessionEstimateText,
  sessionResultsText,
  type Capacity,
} from '../src/features/lobby/capacity';

const capacity: Capacity = {
  workers: 6,
  secondsPerGrade: 9.5,
  measured: true,
  gradesPerMinute: 37.9,
  queuedGrades: 12,
  queueMinutes: 0.3,
  interactiveShare: 0,
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('reading the capacity', () => {
  it('accepts the documented response', () => {
    expect(readCapacity({ ...capacity, extra: 'ignored' })).toEqual(capacity);
  });

  it.each([
    ['no workers', { workers: 0 }],
    ['fractional workers', { workers: 1.5 }],
    ['a string count', { queuedGrades: '12' }],
    ['a negative queue', { queuedGrades: -1 }],
    ['zero speed', { gradesPerMinute: 0 }],
    ['an infinite estimate', { secondsPerGrade: Infinity }],
    ['a missing flag', { measured: undefined }],
    ['a negative queue time', { queueMinutes: -0.1 }],
  ])('rejects %s', (_name, change) => {
    expect(() => readCapacity({ ...capacity, ...change })).toThrow(
      expect.objectContaining({ code: 'INVALID_RESPONSE' }),
    );
  });

  it('rejects something that is not an object', () => {
    expect(() => readCapacity([capacity])).toThrow(
      expect.objectContaining({ code: 'INVALID_RESPONSE' }),
    );
  });

  it('asks the public endpoint, with the session token only when there is one', async () => {
    const fetch = vi.fn(
      async () => new Response(JSON.stringify(capacity), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetch);
    vi.spyOn(session, 'getAccessToken').mockReturnValue(null);
    await expect(capacityApi.read()).resolves.toEqual(capacity);
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/capacity',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json' },
      }),
    );

    vi.spyOn(session, 'getAccessToken').mockReturnValue('token');
    await capacityApi.read();
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/capacity',
      expect.objectContaining({
        headers: { Accept: 'application/json', Authorization: 'Bearer token' },
      }),
    );
  });
});

describe('the grading estimate', () => {
  it('waits for the queue and then grades the new submissions', () => {
    expect(gradingEstimate(capacity, 57)).toBeCloseTo(69 / 37.9);
    expect(gradingEstimate({ ...capacity, queuedGrades: 0 }, 0)).toBe(0);
  });

  it.each([
    [0, 'poniżej minuty'],
    [0.99, 'poniżej minuty'],
    [1, 'ok. 1 min'],
    [1.2, 'ok. 2 min'],
    // 3.0000000000000004: a rounding error does not add a minute.
    [0.1 * 3 * 10, 'ok. 3 min'],
    [59.2, 'ok. 1 h'],
    [60, 'ok. 1 h'],
    [60.5, 'ok. 1 h 1 min'],
    [125.2, 'ok. 2 h 6 min'],
  ])('formats %s minutes as „%s”', (minutes, text) => {
    expect(formatMinutes(minutes)).toBe(text);
  });

  it.each([
    [0, '0 rozwiązań'],
    [1, '1 rozwiązanie'],
    [2, '2 rozwiązania'],
    [4, '4 rozwiązania'],
    [5, '5 rozwiązań'],
    [12, '12 rozwiązań'],
    [22, '22 rozwiązania'],
    [57, '57 rozwiązań'],
  ])('counts %s as „%s”', (count, text) => {
    expect(
      polishCount(count, ['rozwiązanie', 'rozwiązania', 'rozwiązań']),
    ).toBe(text);
  });
});

describe('the texts', () => {
  it('describes a session in „Utwórz lobby”', () => {
    expect(sessionEstimateText(capacity, 19, 3)).toBe(
      'Gdy 19 uczestników odda 3 zadania, serwer sprawdzi testami 57 rozwiązań. Najpierw skończy to, co już czeka: 12 ocen. Sprawdza teraz ok. 38 na minutę, więc testy zajmą ok. 2 min. Ranking szybkości trwa dłużej: każde rozwiązanie jest mierzone wiele razy, osobno, zwykle 30–55 s na uczestnika w każdym zadaniu. Liczy się tylko dla zadań z wzorcami; bez nich wyniki są gotowe zaraz po testach.',
    );
    expect(
      sessionEstimateText(
        { ...capacity, queuedGrades: 0, gradesPerMinute: 6.3, measured: false },
        1,
        1,
      ),
    ).toBe(
      'Gdy 1 uczestnik odda 1 zadanie, serwer sprawdzi testami 1 rozwiązanie. Sprawdza teraz ok. 6 na minutę, więc testy zajmą ok. 1 min (wstępny szacunek). Ranking szybkości trwa dłużej: każde rozwiązanie jest mierzone wiele razy, osobno, zwykle 30–55 s na uczestnika w każdym zadaniu. Liczy się tylko dla zadań z wzorcami; bez nich wyniki są gotowe zaraz po testach.',
    );
    expect(
      sessionEstimateText({ ...capacity, gradesPerMinute: 0.5 }, 4, 2),
    ).toBe(
      'Gdy 4 uczestników odda 2 zadania, serwer sprawdzi testami 8 rozwiązań. Najpierw skończy to, co już czeka: 12 ocen. Sprawdza teraz mniej niż jedno na minutę, więc testy zajmą ok. 40 min. Ranking szybkości trwa dłużej: każde rozwiązanie jest mierzone wiele razy, osobno, zwykle 30–55 s na uczestnika w każdym zadaniu. Liczy się tylko dla zadań z wzorcami; bez nich wyniki są gotowe zaraz po testach.',
    );
  });

  it('says in short when the results, the speed ranking included, are ready', () => {
    expect(sessionResultsText(capacity, 19, 3)).toBe(
      'Wyniki będą gotowe ok. 35–62 min po uruchomieniu testów: najpierw testy ok. 2 min, potem ranking szybkości.',
    );
    expect(
      sessionResultsText(
        { ...capacity, queuedGrades: 0, gradesPerMinute: 6.3, measured: false },
        1,
        1,
      ),
    ).toBe(
      'Wyniki będą gotowe ok. 3–5 min po uruchomieniu testów: najpierw testy ok. 1 min, potem ranking szybkości. To wstępny szacunek.',
    );
  });

  it('gives the host of a waiting lobby the estimate for a full lobby', () => {
    expect(lobbyEstimateText({ ...capacity, gradesPerMinute: 12.6 }, 57)).toBe(
      'Ocena po sesji: ok. 6 min (57 rozwiązań).',
    );
    expect(lobbyEstimateText({ ...capacity, measured: false }, 3)).toBe(
      'Ocena po sesji: poniżej minuty (3 rozwiązania, wstępny szacunek).',
    );
  });

  it('shows the queue only while grades wait', () => {
    expect(queueText({ ...capacity, queuedGrades: 0, queueMinutes: 0 })).toBe(
      undefined,
    );
    expect(queueText({ ...capacity, queuedGrades: 1 })).toBe(
      'Na serwerze czeka 1 ocena · poniżej minuty',
    );
    expect(queueText({ ...capacity, queuedGrades: 3 })).toBe(
      'Na serwerze czekają 3 oceny · poniżej minuty',
    );
    expect(
      queueText({ ...capacity, queuedGrades: 120, queueMinutes: 3.2 }),
    ).toBe('Na serwerze czeka 120 ocen · ok. 4 min');
  });

  it('plans full lobbies on the home page from the speed alone', () => {
    expect(capacityScenarios(capacity)).toEqual([
      {
        lobbies: 1,
        label: '1 lobby × 20 osób',
        submissions: 57,
        estimate: 'ok. 2 min',
      },
      {
        lobbies: 5,
        label: '5 lobby × 20 osób',
        submissions: 285,
        estimate: 'ok. 8 min',
      },
      {
        lobbies: 10,
        label: '10 lobby × 20 osób',
        submissions: 570,
        estimate: 'ok. 16 min',
      },
    ]);
    expect(capacityNote(capacity)).toBe(
      'Serwer ocenia naraz 6 rozwiązań, ok. 38 na minutę. Szacunek zakłada, że w każdym lobby 19 uczestników oddaje po 3 zadania w tej samej chwili; gdy oddają je w trakcie sesji, ocena trwa krócej.',
    );
    expect(capacityNote({ ...capacity, workers: 1, measured: false })).toMatch(
      /^Serwer ocenia naraz 1 rozwiązanie, ok\. 38 na minutę \(wstępny szacunek\)\. /,
    );
    // When „Uruchom” takes a good part of the workers, the note says why fewer are graded.
    expect(
      capacityNote({ ...capacity, gradesPerMinute: 19, interactiveShare: 0.5 }),
    ).toMatch(
      /^Serwer ocenia naraz 6 rozwiązań, ale ok\. 50% mocy zajmuje teraz „Uruchom”, więc ok\. 19 na minutę\. /,
    );
  });

  it('reads the share of „Uruchom” and treats a server without it as having none', () => {
    const base = {
      workers: 6,
      secondsPerGrade: 9.5,
      measured: true,
      gradesPerMinute: 37.9,
      queuedGrades: 0,
      queueMinutes: 0,
    };
    expect(readCapacity(base).interactiveShare).toBe(0);
    expect(
      readCapacity({ ...base, interactiveShare: 0.4 }).interactiveShare,
    ).toBe(0.4);
    expect(() => readCapacity({ ...base, interactiveShare: -1 })).toThrow();
  });
});
