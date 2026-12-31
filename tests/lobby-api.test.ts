import { afterEach, expect, it, vi } from 'vitest';
import { session } from '../src/features/auth/session';
import { javaExample } from '../src/features/lobby/javaExample';
import {
  lobbyApi,
  lobbyError,
  referenceLabel,
} from '../src/features/lobby/lobbyApi';
import { ApiError } from '../src/shared/api/http';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

it('uses the authenticated Java task, lobby and Run wire contracts', async () => {
  const lobby = {
    id: 18,
    name: 'Java',
    joinCode: 'ABCD1234',
    status: 'WAITING',
    role: 'PARTICIPANT',
    maxParticipants: 2,
    durationMinutes: 30,
    resultsPublished: false,
    memberCount: 1,
    endsAt: null,
    allowedLanguages: ['JAVA'],
    members: [{ userId: 3, role: 'PARTICIPANT' }],
    tasks: [{ taskId: 7, title: javaExample.title, position: 0 }],
  };
  vi.spyOn(session, 'getAccessToken').mockReturnValue('test-token');
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  fetch
    .mockResolvedValueOnce(json({ id: 7 }, 201))
    .mockResolvedValueOnce(json({ id: 18 }, 201))
    .mockResolvedValueOnce(json(lobby))
    .mockResolvedValueOnce(json({ ...lobby, status: 'ACTIVE', role: 'HOST' }))
    .mockResolvedValueOnce(
      json({
        language: 'JAVA',
        taskVersionId: 'version-1',
        title: javaExample.title,
        description: javaExample.description,
        files: [
          { path: 'src/Solution.java', type: 'EDITABLE', content: 'starter' },
          { path: 'src/Helpers.java', type: 'READ_ONLY', content: 'helper' },
        ],
        publicTests: [{ testId: 'public-1' }],
      }),
    )
    .mockResolvedValueOnce(
      json({
        taskVersionId: 'version-1',
        result: {
          status: 'WRONG_ANSWER',
          passedTests: 0,
          totalTests: 1,
          testResults: [
            {
              testId: 'public-1',
              status: 'WRONG_ANSWER',
              input: { text: 'codelobby' },
              expectedOutput: 3,
              actualOutput: 0,
            },
          ],
        },
      }),
    );
  const { signal } = new AbortController();
  const settings = { name: 'Java', maxParticipants: 2, durationMinutes: 30 };
  const taskId = await lobbyApi.createTask(javaExample, signal);
  const lobbyId = await lobbyApi.createLobby(settings, [taskId], signal);
  expect(await lobbyApi.join(' abcd1234 ', signal)).toEqual({
    ...lobby,
    evaluationRequested: false,
    tasks: lobby.tasks.map((task) => ({ ...task, submitted: false })),
  });
  const started = await lobbyApi.changeStatus(lobbyId, 'start', signal);
  expect(started.status).toBe('ACTIVE');
  const workspace = await lobbyApi.workspace(lobbyId, taskId, signal);
  expect(workspace.files.map(({ role }) => role)).toEqual([
    'EDITABLE',
    'READ_ONLY',
  ]);
  const snapshot = {
    taskVersionId: workspace.taskVersionId,
    files: [{ path: 'src/Solution.java', content: 'modified' }],
  };
  const result = await lobbyApi.run(lobbyId, taskId, snapshot, signal);
  expect(result.status).toBe('WRONG_ANSWER');
  expect(result.testResults[0]).toMatchObject({
    testId: 'public-1',
    expectedOutput: 3,
    actualOutput: 0,
  });

  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    '/api/tasks',
    '/api/lobbies',
    '/api/lobbies/join',
    '/api/lobbies/18/start',
    '/api/lobbies/18/tasks/7/workspace?language=JAVA',
    '/api/lobbies/18/tasks/7/run',
  ]);
  for (const [, options] of fetch.mock.calls) {
    expect(options.headers.Authorization).toBe('Bearer test-token');
  }
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual(javaExample);
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
    ...settings,
    taskIds: [7],
    allowedLanguages: ['JAVA'],
  });
  expect(JSON.parse(fetch.mock.calls[2][1].body)).toEqual({ code: 'ABCD1234' });
  expect(fetch.mock.calls[4][1].method).toBe('POST');
  expect(JSON.parse(fetch.mock.calls[5][1].body)).toEqual({
    ...snapshot,
    language: 'JAVA',
  });
});

it('prepares frozen ranking cases using one API prefix and the task version', async () => {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('test-token');
  const task = {
    taskId: 7,
    taskVersionId: 'lobby-task-21-JAVA',
    title: 'Graph',
    status: 'UNCONFIGURED',
    editableFiles: ['src/Solution.java'],
    rounds: 0,
    discardedRounds: 0,
    minimumRatio: null,
    entries: [],
    reason: null,
  };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json([task]))
    .mockResolvedValueOnce(json([{ ...task, status: 'PREPARED' }]));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  const [unconfigured] = await lobbyApi.speedRankings(18, signal);
  const files = [{ path: 'src/Solution.java', content: 'reference' }];
  const [prepared] = await lobbyApi.prepareSpeedRanking(
    18,
    unconfigured!,
    { MEDIUM: files, SLOW: files, FAST: files },
    signal,
  );

  expect(prepared?.status).toBe('PREPARED');
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    '/api/lobbies/18/speed-rankings',
    '/api/lobbies/18/speed-rankings/7/prepare',
  ]);
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
    taskVersionId: task.taskVersionId,
    language: 'JAVA',
    files,
    references: { FAST: files, SLOW: files },
  });
});

it('prepares the task’s own references under their keys and names them', async () => {
  vi.spyOn(session, 'getAccessToken').mockReturnValue('test-token');
  const task = {
    taskId: 7,
    taskVersionId: 'lobby-task-21-JAVA',
    title: 'Graph',
    status: 'UNCONFIGURED',
    editableFiles: ['src/Solution.java'],
    rounds: 0,
    discardedRounds: 0,
    minimumRatio: null,
    entries: [],
    reason: null,
    references: [],
    slots: [
      { key: 'R1', label: 'Słaby', anchor: false },
      { key: 'MEDIUM', label: 'Średni', anchor: true },
      { key: 'R3', label: 'Dobry', anchor: false },
    ],
  };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(json([task]))
    .mockResolvedValueOnce(json([{ ...task, status: 'PREPARED' }]));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  const [unconfigured] = await lobbyApi.speedRankings(18, signal);
  const medium = [{ path: 'src/Solution.java', content: 'medium' }];
  const slow = [{ path: 'src/Solution.java', content: 'slow' }];

  await lobbyApi.prepareSpeedRanking(
    18,
    unconfigured!,
    { MEDIUM: medium, R1: slow },
    signal,
  );

  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
    taskVersionId: task.taskVersionId,
    language: 'JAVA',
    files: medium,
    references: { R1: slow },
  });
  expect(referenceLabel(unconfigured!, 'R3')).toBe('3 · Dobry');
  expect(referenceLabel({ slots: [] }, 'FAST')).toBe('Szybkie');
});

it('never shows the server’s own English message', () => {
  expect(
    lobbyError(
      new ApiError('SOMETHING_NEW', 500, 'An unexpected error occurred'),
    ),
  ).toBe('Serwer jest chwilowo niedostępny. Spróbuj ponownie za chwilę.');
  expect(
    lobbyError(new ApiError('SOMETHING_NEW', 409, 'Lobby must be waiting')),
  ).toBe('Nie udało się wykonać operacji. Spróbuj ponownie.');
  expect(lobbyError(new Error('boom'))).toBe(
    'Nie udało się wykonać operacji. Spróbuj ponownie.',
  );
  // A lost connection, in the words of the sign-in page.
  expect(lobbyError(new ApiError('NETWORK_ERROR'))).toBe(
    'Nie można połączyć się z serwerem. Sprawdź połączenie i spróbuj ponownie.',
  );
  expect(
    lobbyError(
      new ApiError('LOBBY_HOST_REQUIRED', 403, 'Only the lobby host can…'),
    ),
  ).toBe('To może zrobić tylko prowadzący lobby.');
});
