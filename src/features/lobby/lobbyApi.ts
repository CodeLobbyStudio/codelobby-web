import { noteArrival } from '../workspace/arrival';
import { session } from '../auth/session';
import {
  deleteJson,
  ApiError,
  getJson,
  isRecord,
  postJson,
  putJson,
} from '../../shared/api/http';
import type { RunResult, RunSnapshot, TestResult } from '../workspace/runTypes';

export type LobbyStatus = 'WAITING' | 'ACTIVE' | 'FINISHED' | 'CLOSED';
export type LobbyRole = 'HOST' | 'PARTICIPANT';
export type FileRole =
  'EDITABLE' | 'READ_ONLY' | 'VISIBLE_TEST' | 'HIDDEN_TEST';

export type TaskFile = { path: string; type: FileRole; content: string };
export type JavaMethod = {
  className: string;
  methodName: string;
  parameterTypes: string[];
  returnType: string;
};
export type JavaSuite = {
  mainClass: string;
  testIds: string[];
  method?: JavaMethod;
};
/**
 * A reference solution for the speed ranking: the author's own version of the files the
 * participant edits, with a short label. Exactly one reference of a task is the anchor.
 */
export type TaskReference = {
  label: string;
  anchor: boolean;
  files: { path: string; content: string }[];
};

export type JavaTaskInput = {
  title: string;
  description: string;
  difficulty: 'EASY';
  languages: {
    language: 'JAVA';
    files: TaskFile[];
    javaPublicTests?: JavaSuite;
    javaHiddenTests?: JavaSuite;
    javaReferences?: TaskReference[];
  }[];
};

/** A saved task as the Java creator edits it. */
export type EditableTask = {
  id: number;
  title: string;
  description: string;
  difficulty: string | null;
  files: TaskFile[];
  method?: JavaMethod;
  /** Speed-ranking reference solutions, in the author's order. */
  references: TaskReference[];
  /** Languages other than Java, sent back unchanged when the task is saved. */
  otherLanguages: Record<string, unknown>[];
};

/** One page of the author's saved tasks. */
export type OwnedTasks = {
  tasks: {
    id: number;
    title: string;
    languages: string[];
    difficulty: string | null;
  }[];
  totalPages: number;
  /** On all the pages together. */
  total?: number;
};

export type LobbySettings = {
  name: string;
  maxParticipants: number;
  durationMinutes: number;
};

type LobbyMember = { userId: number; role: LobbyRole; displayName?: string };
export type LobbyTaskProgress = 'NOT_OPENED' | 'OPENED' | 'SUBMITTED';
type ParticipantProgress = {
  userId: number;
  emailId: string;
  studentNumber?: string;
  tasks: Partial<Record<number, LobbyTaskProgress>>;
};
export type LobbyTask = {
  taskId: number;
  title: string;
  position: number;
  submitted: boolean;
  ownSubmissionId?: number;
};

export type LobbySubmission = {
  id: number;
  userId: number;
  taskId: number;
  title: string;
  submittedAt: string;
};

type TestCounts = { passed: number; total: number };
/**
 * One test of a grade, for the host: a hidden test has only its result, a public one
 * also its input and the expected and actual output.
 */
export type GradeTest = {
  id: string;
  hidden: boolean;
  status: string;
  input?: unknown;
  expectedOutput?: unknown;
  actualOutput?: unknown;
};
export type SubmissionGrade =
  | { state: 'QUEUED' | 'RUNNING' }
  | { state: 'FAILED'; code: string; retryable: boolean }
  | {
      state: 'FINISHED';
      verdict: string;
      publicTests: TestCounts;
      hiddenTests: TestCounts;
      /** Test by test, in the host's view of one solution graded since this was stored. */
      tests?: GradeTest[];
      /** The time it had for all the tests, when the task's references made it more than usual. */
      cpuLimitMs?: number;
    };

export type Lobby = {
  id: number;
  name: string;
  joinCode: string;
  status: LobbyStatus;
  role: LobbyRole;
  maxParticipants: number;
  durationMinutes: number;
  /** None before the start. */
  startedAt?: string;
  endsAt: string | null;
  allowedLanguages: string[];
  memberCount: number;
  members: LobbyMember[];
  tasks: LobbyTask[];
  speedRankingAvailable?: boolean;
  resultsPublished: boolean;
  /** The host started the tests and the speed ranking after the session ("Uruchom testy"). */
  evaluationRequested: boolean;
  participantProgress?: ParticipantProgress[];
};

export type LobbySummary = Pick<
  Lobby,
  'id' | 'name' | 'status' | 'role' | 'resultsPublished'
>;

/**
 * The key a reference is measured under: MEDIUM for the anchor, R1…R5 for a task's other
 * references, FAST and SLOW in lobbies made before tasks had references.
 */
export type ReferenceLevel = string;
export type SolutionFile = RunSnapshot['files'][number];
export type ReferenceSolutions = Record<ReferenceLevel, SolutionFile[]>;
export type RankingReference = Omit<
  SpeedRankingRow,
  'bestRank' | 'worstRank' | 'userId' | 'mine'
> & { level: ReferenceLevel };

/** A place for one reference: label is null in lobbies made before tasks had references. */
export type RankingSlot = {
  key: ReferenceLevel;
  label: string | null;
  anchor: boolean;
};

const legacySlots: RankingSlot[] = [
  { key: 'SLOW', label: null, anchor: false },
  { key: 'MEDIUM', label: null, anchor: true },
  { key: 'FAST', label: null, anchor: false },
];

const referenceKey = /^[A-Z][A-Z0-9_]{0,23}$/;

export type SpeedRankingRow = {
  /** Missing for the other participants in a participant's view of shared results. */
  userId?: number;
  /** The viewer's own row. */
  mine: boolean;
  bestRank: number;
  worstRank: number;
  cpuMs: number;
  relativeTime: number;
  lower: number;
  upper: number;
  /** How the time compares with the anchor's; missing in results measured before it existed. */
  relation?: SpeedRelation;
};

const speedRelations = ['FASTER', 'EQUIVALENT', 'SLOWER', 'UNDECIDED'] as const;
/**
 * The program against the anchor with the ranking's margin (minimumRatio): FASTER or
 * SLOWER by more than the margin, EQUIVALENT within it, or UNDECIDED when the measurements
 * cannot tell. The anchor itself is EQUIVALENT.
 */
export type SpeedRelation = (typeof speedRelations)[number];

/** An unknown or missing relation (an older or newer backend) is left out, not an error. */
function speedRelation(value: unknown) {
  const relation = speedRelations.find((item) => item === value);
  return relation && { relation };
}

const speedRankingStates = [
  'UNCONFIGURED',
  'PREPARED',
  'WAITING_FOR_GRADES',
  'GRADING_BLOCKED',
  'QUEUED',
  'RUNNING',
  'READY',
  'UNAVAILABLE',
] as const;
export type SpeedRankingState = (typeof speedRankingStates)[number];

export type SpeedRanking = {
  taskId: number;
  taskVersionId: string;
  title: string;
  status: SpeedRankingState;
  editableFiles: string[];
  rounds: number;
  discardedRounds: number;
  minimumRatio: number | null;
  /** The seed of the measurement's random round order, when the Runner reported it. */
  seed?: number;
  entries: SpeedRankingRow[];
  reason: string | null;
  references: RankingReference[];
  /** The task's references in order; the anchor is the one every time is relative to. */
  slots: RankingSlot[];
  editor?: {
    project: WorkspaceFile[];
    savedReferences: Partial<ReferenceSolutions>;
  };
};

export const lobbyStatusLabels: Record<LobbyStatus, string> = {
  WAITING: 'Oczekiwanie na start',
  ACTIVE: 'Sesja trwa',
  FINISHED: 'Sesja zakończona',
  CLOSED: 'Lobby zamknięte',
};

export const lobbyRoleLabels: Record<LobbyRole, string> = {
  HOST: 'Prowadzący',
  PARTICIPANT: 'Uczestnik',
};

export type WorkspaceFile = {
  path: string;
  role: 'EDITABLE' | 'READ_ONLY';
  content: string;
};

export type Workspace = {
  taskVersionId: string;
  title: string;
  description: string;
  files: WorkspaceFile[];
  canSubmit: boolean;
  canRun: boolean;
  draftRevision?: number;
  /** The time a solution has for all the tests together. */
  cpuLimitMs?: number;
  endsAt?: number;
  serverNow?: number;
  tests: {
    id: string;
    title: string;
    input?: string;
    expectedOutput?: string;
  }[];
};

function invalidResponse(): never {
  throw new ApiError('INVALID_RESPONSE');
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : invalidResponse();
}

function string(value: unknown): string {
  return typeof value === 'string' ? value : invalidResponse();
}

function number(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : invalidResponse();
}

function positiveMeasurement(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : invalidResponse();
}

function readSpeedRanking(value: unknown): SpeedRanking {
  const data = record(value);
  const state = speedRankingStates.find((item) => item === data.status);
  if (!state) return invalidResponse();
  const entries = array(data.entries, (item) => {
    const row = record(item);
    return {
      ...(row.userId != null && { userId: number(row.userId) }),
      mine: optionalFlag(row.mine),
      bestRank: number(row.bestRank),
      worstRank: number(row.worstRank),
      cpuMs: positiveMeasurement(row.cpuMs),
      relativeTime: positiveMeasurement(row.relativeTime),
      lower: positiveMeasurement(row.lower),
      upper: positiveMeasurement(row.upper),
      ...speedRelation(row.relation),
    };
  });
  const rounds = number(data.rounds);
  const minimumRatio =
    data.minimumRatio === null ? null : positiveMeasurement(data.minimumRatio);
  if (
    state === 'READY' &&
    (!rounds ||
      minimumRatio === null ||
      minimumRatio < 1 ||
      data.reason !== null ||
      new Set(entries.flatMap(({ userId }) => (userId ? [userId] : [])))
        .size !== entries.filter(({ userId }) => userId !== undefined).length ||
      entries.filter(({ mine }) => mine).length > 1 ||
      entries.some(
        (row) =>
          (row.userId !== undefined && row.userId < 1) ||
          row.bestRank < 1 ||
          row.bestRank > row.worstRank ||
          row.worstRank > 20 ||
          row.lower > row.relativeTime ||
          row.upper < row.relativeTime,
      ))
  )
    return invalidResponse();

  const references = array(data.references ?? [], (value): RankingReference => {
    const ref = record(value);
    const level = string(ref.level);
    if (!referenceKey.test(level)) return invalidResponse();
    return {
      level,
      cpuMs: positiveMeasurement(ref.cpuMs),
      relativeTime: positiveMeasurement(ref.relativeTime),
      lower: positiveMeasurement(ref.lower),
      upper: positiveMeasurement(ref.upper),
      ...speedRelation(ref.relation),
    };
  });
  const editor = data.editor == null ? undefined : record(data.editor);
  const savedReferences = editor ? record(editor.savedReferences) : undefined;
  const saved: Partial<ReferenceSolutions> = {};
  for (const [level, files] of Object.entries(savedReferences ?? {})) {
    if (!referenceKey.test(level)) return invalidResponse();
    if (files != null) {
      saved[level] = array(files, (value) => {
        const file = record(value);
        return { path: string(file.path), content: string(file.content) };
      });
    }
  }
  const slots =
    data.slots == null
      ? legacySlots
      : array(data.slots, (value): RankingSlot => {
          const slot = record(value);
          const key = string(slot.key);
          if (!referenceKey.test(key) || typeof slot.anchor !== 'boolean')
            return invalidResponse();
          return {
            key,
            label: slot.label == null ? null : string(slot.label),
            anchor: slot.anchor,
          };
        });
  if (slots.filter(({ anchor }) => anchor).length !== 1)
    return invalidResponse();

  return {
    taskId: number(data.taskId),
    taskVersionId: string(data.taskVersionId),
    title: string(data.title),
    status: state,
    editableFiles: array(data.editableFiles, string),
    rounds,
    discardedRounds: number(data.discardedRounds),
    minimumRatio,
    ...(typeof data.seed === 'number' &&
      Number.isInteger(data.seed) && { seed: data.seed }),
    reason: data.reason === null ? null : string(data.reason),
    entries,
    references,
    slots,
    ...(editor && {
      editor: {
        project: array(editor.project, workspaceFile),
        savedReferences: saved,
      },
    }),
  };
}

function optionalFlag(value: unknown): boolean {
  if (value === undefined) return false;
  return typeof value === 'boolean' ? value : invalidResponse();
}

function array<T>(value: unknown, read: (item: unknown) => T): T[] {
  return Array.isArray(value) ? value.map(read) : invalidResponse();
}

const fileRoles: readonly FileRole[] = [
  'EDITABLE',
  'READ_ONLY',
  'VISIBLE_TEST',
  'HIDDEN_TEST',
];

function taskFile(value: unknown): TaskFile {
  const file = record(value);
  const type = fileRoles.find((role) => role === file.type);
  if (!type) return invalidResponse();
  return { path: string(file.path), type, content: string(file.content) };
}

function suiteMethod(value: unknown): JavaMethod | undefined {
  if (value === undefined || value === null) return undefined;
  const method = record(value).method;
  if (method === undefined || method === null) return undefined;
  const definition = record(method);
  return {
    className: string(definition.className),
    methodName: string(definition.methodName),
    parameterTypes: array(definition.parameterTypes, string),
    returnType: string(definition.returnType),
  };
}

function taskReference(value: unknown): TaskReference {
  const reference = record(value);
  if (typeof reference.anchor !== 'boolean') return invalidResponse();
  return {
    label: string(reference.label),
    anchor: reference.anchor,
    files: array(reference.files, (item) => {
      const file = record(item);
      return { path: string(file.path), content: string(file.content) };
    }),
  };
}

function editableTask(value: unknown): EditableTask {
  const data = record(value);
  const languages = array(data.languages, record);
  const java = languages.find(({ language }) => language === 'JAVA');
  if (!java) throw new ApiError('TASK_NOT_JAVA');
  const difficulty = data.difficulty ?? null;
  return {
    id: number(data.id),
    title: string(data.title),
    description: string(data.description),
    difficulty: difficulty === null ? null : string(difficulty),
    files: array(java.files, taskFile),
    method:
      suiteMethod(java.javaPublicTests) ?? suiteMethod(java.javaHiddenTests),
    references: array(java.javaReferences ?? [], taskReference),
    otherLanguages: languages.filter((language) => language !== java),
  };
}

function role(value: unknown): LobbyRole {
  return value === 'HOST' || value === 'PARTICIPANT'
    ? value
    : invalidResponse();
}

function status(value: unknown): LobbyStatus {
  return value === 'WAITING' ||
    value === 'ACTIVE' ||
    value === 'FINISHED' ||
    value === 'CLOSED'
    ? value
    : invalidResponse();
}

function lobbySummary(value: unknown): LobbySummary {
  const data = record(value);
  return {
    id: number(data.id),
    name: string(data.name),
    status: status(data.status),
    role: role(data.role),
    resultsPublished: optionalFlag(data.resultsPublished),
  };
}

function lobby(value: unknown): Lobby {
  const data = record(value);
  const summary = lobbySummary(data);
  return {
    ...summary,
    evaluationRequested: optionalFlag(data.evaluationRequested),
    joinCode: string(data.joinCode),
    maxParticipants: number(data.maxParticipants),
    durationMinutes: number(data.durationMinutes),
    ...(optionalFlag(data.speedRankingAvailable) && {
      speedRankingAvailable: true,
    }),
    ...(data.startedAt != null && { startedAt: string(data.startedAt) }),
    endsAt: data.endsAt === null ? null : string(data.endsAt),
    allowedLanguages: array(data.allowedLanguages, string),
    memberCount:
      data.memberCount === undefined && Array.isArray(data.members)
        ? data.members.length
        : number(data.memberCount),
    members: array(data.members, (value) => {
      const item = record(value);
      return {
        userId: number(item.userId),
        role: role(item.role),
        ...(item.displayName != null && {
          displayName: string(item.displayName),
        }),
      };
    }),
    tasks: array(data.tasks, (value) => {
      const item = record(value);
      return {
        taskId: number(item.taskId),
        title: string(item.title),
        position: number(item.position),
        submitted: optionalFlag(item.submitted),
        ...(item.ownSubmissionId != null && {
          ownSubmissionId: number(item.ownSubmissionId),
        }),
      };
    }),
    ...(summary.role === 'HOST' &&
      data.participantProgress !== undefined && {
        participantProgress: array(
          data.participantProgress,
          readParticipantProgress,
        ),
      }),
  };
}

function readParticipantProgress(value: unknown): ParticipantProgress {
  const data = record(value);
  const tasks: ParticipantProgress['tasks'] = {};
  for (const [taskId, progress] of Object.entries(record(data.tasks))) {
    const id = positiveId(taskId);
    if (id === null || (progress !== 'OPENED' && progress !== 'SUBMITTED')) {
      return invalidResponse();
    }
    tasks[id] = progress;
  }
  return {
    userId: number(data.userId),
    emailId: string(data.emailId),
    ...(data.studentNumber != null && {
      studentNumber: string(data.studentNumber),
    }),
    tasks,
  };
}

function workspaceFile(value: unknown): WorkspaceFile {
  const file = record(value);
  if (file.type !== 'EDITABLE' && file.type !== 'READ_ONLY') {
    return invalidResponse();
  }
  return {
    path: string(file.path),
    role: file.type,
    content: string(file.content),
  };
}

function workspace(value: unknown): Workspace {
  const data = record(value);
  const files = array(data.files, workspaceFile);
  if (
    data.language !== 'JAVA' ||
    !files.some((file) => file.role === 'EDITABLE')
  ) {
    return invalidResponse();
  }
  return noteArrival({
    taskVersionId: string(data.taskVersionId),
    title: string(data.title),
    description: string(data.description),
    files,
    canSubmit: optionalFlag(data.canSubmit),
    canRun:
      data.canRun === undefined
        ? Array.isArray(data.publicTests) && data.publicTests.length > 0
        : optionalFlag(data.canRun),
    ...(data.draftRevision != null && {
      draftRevision: number(data.draftRevision),
    }),
    ...(data.endsAt != null && { endsAt: Date.parse(string(data.endsAt)) }),
    ...(data.serverNow != null && {
      serverNow: Date.parse(string(data.serverNow)),
    }),
    ...(data.cpuLimitMs != null && {
      cpuLimitMs: positiveMeasurement(data.cpuLimitMs),
    }),
    tests: array(data.publicTests, (value) => {
      const test = record(value);
      const id = string(test.testId);
      return {
        id,
        title: test.title === undefined ? id : string(test.title),
        ...(test.input !== undefined && { input: string(test.input) }),
        ...(test.expectedOutput !== undefined && {
          expectedOutput: string(test.expectedOutput),
        }),
      };
    }),
  });
}

function submission(value: unknown): LobbySubmission {
  const data = record(value);
  return {
    id: number(data.id),
    userId: number(data.userId),
    taskId: number(data.taskId),
    title: string(data.title),
    submittedAt: string(data.submittedAt),
  };
}

function gradeTest(value: unknown): GradeTest {
  const data = record(value);
  const hidden = data.hidden === true;
  return {
    id: string(data.testId),
    hidden,
    status: string(data.status),
    ...(!hidden && {
      input: data.input ?? undefined,
      expectedOutput: data.expectedOutput ?? undefined,
      actualOutput: data.actualOutput ?? undefined,
    }),
  };
}

function testCounts(value: unknown): TestCounts {
  const data = record(value);
  const passed = number(data.passed);
  const total = number(data.total);
  return passed <= total ? { passed, total } : invalidResponse();
}

function readSubmissionGrade(value: unknown): SubmissionGrade {
  const data = record(value);
  if (data.state === 'QUEUED' || data.state === 'RUNNING') {
    return { state: data.state };
  }
  if (data.state === 'FAILED') {
    const error = record(data.error);
    return {
      state: data.state,
      code: string(error.code),
      retryable: optionalFlag(error.retryable),
    };
  }
  if (data.state !== 'FINISHED') return invalidResponse();
  const result = record(data.result);
  return {
    state: data.state,
    verdict: string(result.status),
    publicTests: testCounts(result.publicTests),
    hiddenTests: testCounts(result.hiddenTests),
    ...(result.tests != null && { tests: array(result.tests, gradeTest) }),
    ...(result.cpuLimitMs != null && {
      cpuLimitMs: positiveMeasurement(result.cpuLimitMs),
    }),
  };
}

function lobbyGrade(value: unknown) {
  const data = record(value);
  return {
    submissionId: number(data.submissionId),
    // Submissions from before grading existed have no grade at all.
    grade:
      data.grade == null
        ? ({
            state: 'FAILED',
            code: 'NOT_GRADED',
            retryable: false,
          } satisfies SubmissionGrade)
        : readSubmissionGrade(data.grade),
  };
}

function submissionPath(lobbyId: number, submissionId: number) {
  return `/lobbies/${lobbyId}/submissions/${submissionId}`;
}

function testResult(value: unknown): TestResult {
  const data = record(value);
  return {
    testId: string(data.testId),
    status: string(data.status),
    input: data.input,
    expectedOutput: data.expectedOutput,
    actualOutput: data.actualOutput,
    ...printed('stdout', data.stdout),
    ...printed('stderr', data.stderr),
  };
}

/** A text of a program's console, left out when there is none. */
function printed(name: 'stdout' | 'stderr', value: unknown) {
  return typeof value === 'string' && value.trim() ? { [name]: value } : {};
}

/**
 * Sends with a token good for a while yet; when the server refuses it (it ran out), once more
 * with a new one from the session cookie. An ended session signs the person out.
 */
async function authenticated(send: (token: string) => Promise<unknown>) {
  // A usable token sends at once, in this same turn (keepalive saves as the page closes).
  const token = session.usableToken() ?? (await session.freshToken());
  if (!token) throw new ApiError('SESSION_REJECTED', 401);
  try {
    return await send(token);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
    const renewed = await session.renewAfterRejection(token);
    if (!renewed) throw error;
    return await send(renewed);
  }
}

function get(path: string, signal: AbortSignal) {
  return authenticated((token) => getJson(path, token, signal));
}

function post(
  path: string,
  body: unknown,
  signal: AbortSignal,
  timeout?: number,
) {
  return authenticated((token) => postJson(path, body, signal, timeout, token));
}

function remove(path: string, signal: AbortSignal) {
  return authenticated((token) => deleteJson(path, token, signal));
}

async function runWorkspace(
  path: string,
  snapshot: RunSnapshot,
  signal: AbortSignal,
): Promise<RunResult> {
  const data = record(
    await post(path, { ...snapshot, language: 'JAVA' }, signal, 70000),
  );
  if (data.taskVersionId !== snapshot.taskVersionId) return invalidResponse();
  const result = record(data.result);
  return {
    status: string(result.status),
    passedTests: number(result.passedTests),
    totalTests: number(result.totalTests),
    testResults: array(result.testResults, testResult),
    compileOutput:
      typeof result.compileOutput === 'string' ? result.compileOutput : null,
  };
}

const practicePath = '/tasks/practice/sum';

export const practiceApi = {
  async workspace(signal: AbortSignal) {
    return workspace(await get(practicePath + '/workspace', signal));
  },
  run(snapshot: RunSnapshot, signal: AbortSignal) {
    return runWorkspace(practicePath + '/run', snapshot, signal);
  },
};

/** The key of the reference every time is measured against. */
export function anchorKey(task: Pick<SpeedRanking, 'slots'>) {
  return task.slots.find(({ anchor }) => anchor)?.key ?? 'MEDIUM';
}

/** How many references the task brought with it: the ranking can prepare itself from them at start. */
export function savedReferenceCount(
  task: Pick<SpeedRanking, 'slots' | 'editor'>,
) {
  const saved = task.editor?.savedReferences ?? {};
  const filled = task.slots.filter(({ key }) =>
    saved[key]?.some(({ content }) => content.trim()),
  );
  // Without the anchor nothing can be measured relative to it.
  return filled.some(({ key }) => key === anchorKey(task)) ? filled.length : 0;
}

/** „1 wzorzec”, „3 wzorce”, „5 wzorców”. */
export function referenceCount(count: number) {
  const tens = count % 100;
  const ones = count % 10;
  if (count === 1) return '1 wzorzec';
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14))
    return `${count} wzorce`;
  return `${count} wzorców`;
}

const legacyReferenceLabels: Record<string, string> = {
  SLOW: 'Wolne',
  MEDIUM: 'Średnie',
  FAST: 'Szybkie',
};

/**
 * A reference in a sentence or a chart: „Wzorzec „Binarnie””. One saved without a name is called
 * „Wzorzec 1” already (referencesForSave), so that stands as it is.
 */
export function referenceTitle(name: string) {
  return isNumberedReference(name) ? name : `Wzorzec „${name}”`;
}

/** The name a reference gets when its author gave it none: „Wzorzec 1”. */
export function isNumberedReference(name: string) {
  return /^Wzorzec \d+$/.test(name);
}

/** How the lobby names a reference: its number and the author's label, or the old level names. */
export function referenceLabel(
  task: Pick<SpeedRanking, 'slots'>,
  key: ReferenceLevel,
) {
  const index = task.slots.findIndex((slot) => slot.key === key);
  const label = task.slots[index]?.label;
  return label
    ? `${index + 1} · ${label}`
    : (legacyReferenceLabels[key] ?? key);
}

export const lobbyApi = {
  async speedRankings(id: number, signal: AbortSignal) {
    return array(
      await get(`/lobbies/${id}/speed-rankings`, signal),
      readSpeedRanking,
    );
  },

  async prepareSpeedRanking(
    lobbyId: number,
    task: SpeedRanking,
    solutions: Partial<ReferenceSolutions>,
    signal: AbortSignal,
  ) {
    return array(
      await post(
        `/lobbies/${lobbyId}/speed-rankings/${task.taskId}/prepare`,
        {
          taskVersionId: task.taskVersionId,
          language: 'JAVA',
          // The anchor's files; the task's other references are measured against them.
          files: solutions[anchorKey(task)],
          references: Object.fromEntries(
            task.slots
              .filter(({ anchor, key }) => !anchor && solutions[key])
              .map(({ key }) => [key, solutions[key]]),
          ),
        },
        signal,
        165000,
      ),
      readSpeedRanking,
    );
  },
  async list(signal: AbortSignal) {
    return array(await get('/lobbies', signal), lobbySummary);
  },
  /** `title`: only the tasks whose title has these words in it. */
  async ownedTasks(
    page: number,
    signal: AbortSignal,
    title = '',
  ): Promise<OwnedTasks> {
    const asked = new URLSearchParams({ page: String(page), size: '20' });
    if (title) asked.set('title', title);
    const data = record(await get(`/tasks/mine?${asked}`, signal));
    const { totalPages, totalElements } = record(data.page);
    return {
      tasks: array(data.content, (value) => {
        const task = record(value);
        const difficulty = task.difficulty ?? null;
        return {
          id: number(task.id),
          title: string(task.title),
          languages: array(task.languages, string),
          difficulty: difficulty === null ? null : string(difficulty),
        };
      }),
      totalPages: number(totalPages),
      ...(totalElements !== undefined && { total: number(totalElements) }),
    };
  },
  async createTask(input: JavaTaskInput, signal: AbortSignal) {
    return number(record(await post('/tasks', input, signal)).id);
  },
  async taskForEdit(taskId: number, signal: AbortSignal) {
    return editableTask(await get(`/tasks/${taskId}/edit`, signal));
  },
  /** Replaces the saved task; existing lobbies keep the version they started with. */
  async updateTask(
    task: Pick<EditableTask, 'id' | 'difficulty' | 'otherLanguages'>,
    input: JavaTaskInput,
    signal: AbortSignal,
  ) {
    const body = {
      ...input,
      difficulty: task.difficulty,
      languages: [...input.languages, ...task.otherLanguages],
    };
    return number(
      record(
        await authenticated((token) =>
          putJson(`/tasks/${task.id}`, body, token, false, signal),
        ),
      ).id,
    );
  },
  /** The task leaves the author's list; lobbies made with it keep their own copy. */
  async deleteTask(taskId: number, signal: AbortSignal) {
    await remove(`/tasks/${taskId}`, signal);
    return true;
  },
  /** The same task once more, „… (kopia)”, to be changed on its own. */
  async duplicateTask(taskId: number, signal: AbortSignal) {
    return number(
      record(await post(`/tasks/${taskId}/duplicate`, {}, signal)).id,
    );
  },
  async createLobby(
    settings: LobbySettings,
    taskIds: number[],
    signal: AbortSignal,
  ) {
    const data = await post(
      '/lobbies',
      { ...settings, taskIds, allowedLanguages: ['JAVA'] },
      signal,
    );
    return number(record(data).id);
  },
  async join(code: string, signal: AbortSignal) {
    return lobby(
      await post('/lobbies/join', { code: code.trim().toUpperCase() }, signal),
    );
  },
  async details(id: number, signal: AbortSignal) {
    return lobby(await get('/lobbies/' + id, signal));
  },
  async changeStatus(
    id: number,
    action: 'start' | 'finish',
    signal: AbortSignal,
  ) {
    return lobby(await post('/lobbies/' + id + '/' + action, {}, signal));
  },
  /** More time for everyone in a running session. */
  async addTime(id: number, minutes: number, signal: AbortSignal) {
    return lobby(await post(`/lobbies/${id}/extend`, { minutes }, signal));
  },
  /** Only before the start: nobody has any work in it yet. */
  async deleteLobby(id: number, signal: AbortSignal) {
    await remove(`/lobbies/${id}`, signal);
    return true;
  },
  /** A participant goes out of the waiting room; the code lets them in again. */
  async leaveLobby(id: number, signal: AbortSignal) {
    await remove(`/lobbies/${id}/members/me`, signal);
    return true;
  },
  async workspace(lobbyId: number, taskId: number, signal: AbortSignal) {
    return workspace(
      await post(
        '/lobbies/' + lobbyId + '/tasks/' + taskId + '/workspace?language=JAVA',
        undefined,
        signal,
      ),
    );
  },
  async saveDraft(
    lobbyId: number,
    taskId: number,
    snapshot: RunSnapshot,
    revision: number,
    keepalive: boolean,
  ) {
    const data = record(
      await authenticated((token) =>
        putJson(
          `/lobbies/${lobbyId}/tasks/${taskId}/draft`,
          { revision, solution: { ...snapshot, language: 'JAVA' } },
          token,
          keepalive,
        ),
      ),
    );
    return number(data.revision);
  },
  /** "Uruchom testy": grades and measures everyone's solutions after the session. */
  async requestEvaluation(id: number, signal: AbortSignal) {
    return lobby(await post(`/lobbies/${id}/evaluate`, {}, signal));
  },
  /**
   * "Uruchom testy ponownie": every solution graded again on its frozen tests and the speed
   * ranking measured again, before the results are shared.
   */
  async rerunEvaluation(id: number, signal: AbortSignal) {
    return lobby(await post(`/lobbies/${id}/evaluate/again`, {}, signal));
  },
  async publishResults(id: number, signal: AbortSignal) {
    return lobby(await post(`/lobbies/${id}/results/publish`, {}, signal));
  },
  run(
    lobbyId: number,
    taskId: number,
    snapshot: RunSnapshot,
    signal: AbortSignal,
  ) {
    return runWorkspace(
      '/lobbies/' + lobbyId + '/tasks/' + taskId + '/run',
      snapshot,
      signal,
    );
  },
  async submitSolution(
    lobbyId: number,
    taskId: number,
    snapshot: RunSnapshot,
    signal: AbortSignal,
  ) {
    return submission(
      await post(
        `/lobbies/${lobbyId}/tasks/${taskId}/submission`,
        { ...snapshot, language: 'JAVA' },
        signal,
      ),
    );
  },
  async submissions(lobbyId: number, signal: AbortSignal) {
    return array(
      await get(`/lobbies/${lobbyId}/submissions`, signal),
      submission,
    );
  },
  /** Every submission's grade in one request: the host's view of the results. */
  async lobbyGrades(lobbyId: number, signal: AbortSignal) {
    return array(await get(`/lobbies/${lobbyId}/grades`, signal), lobbyGrade);
  },
  async submissionGrade(
    lobbyId: number,
    submissionId: number,
    signal: AbortSignal,
  ) {
    return readSubmissionGrade(
      await get(submissionPath(lobbyId, submissionId) + '/grading', signal),
    );
  },
  async retrySubmissionGrade(
    lobbyId: number,
    submissionId: number,
    signal: AbortSignal,
  ) {
    return readSubmissionGrade(
      await post(
        submissionPath(lobbyId, submissionId) + '/grading/retry',
        undefined,
        signal,
      ),
    );
  },
  async submissionReview(
    lobbyId: number,
    submissionId: number,
    signal: AbortSignal,
  ) {
    const data = record(
      await get(submissionPath(lobbyId, submissionId) + '/review', signal),
    );
    return {
      files: array(data.files, (value) => {
        const file = record(value);
        return { path: string(file.path), content: string(file.content) };
      }),
      hasPublicTests: data.hasPublicTests !== false,
      // The task as the participant saw it; an older backend sends none of it.
      title: data.title == null ? undefined : string(data.title),
      description: data.description == null ? '' : string(data.description),
      taskFiles:
        data.taskFiles == null ? [] : array(data.taskFiles, workspaceFile),
      publicTestIds:
        data.publicTestIds == null ? [] : array(data.publicTestIds, string),
    };
  },
};

export function positiveId(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

const errorLabels: Record<string, string> = {
  DRAFT_VERSION_MISMATCH:
    'W innym oknie zapisano inną wersję tego kodu. Wróć do edytora i wybierz, która zostaje.',
  RESULTS_PENDING:
    'Trwa zapisywanie rozwiązań, ocenianie lub pomiar czasu. Spróbuj ponownie za chwilę.',
  RESULTS_NOT_PUBLISHED: 'Prowadzący jeszcze nie udostępnił wyników.',
  RESULTS_ALREADY_PUBLISHED: 'Wyniki tej sesji zostały już udostępnione.',
  EVALUATION_NOT_REQUESTED: 'Najpierw uruchom testy.',
  TIMEOUT: 'Serwer nie odpowiedział na czas. Operacja może nadal trwać.',
  RUNNER_TIMEOUT: 'Przekroczono czas oczekiwania. Testy mogą nadal trwać.',
  NETWORK_ERROR:
    'Nie można połączyć się z serwerem. Sprawdź połączenie i spróbuj ponownie.',
  RUNNER_UNAVAILABLE:
    'Serwer testów jest chwilowo niedostępny. Spróbuj ponownie za chwilę.',
  RUNNER_BUSY:
    'Serwer testów sprawdza teraz inne rozwiązania. Spróbuj ponownie za chwilę.',
  RUNNER_INVALID_RESPONSE:
    'Serwer testów zwrócił nieprawidłowy wynik. Spróbuj ponownie.',
  RUN_INPUT_REJECTED:
    'Nie udało się uruchomić tego kodu z testami zadania. Sprawdź pliki i spróbuj ponownie.',
  TASK_TESTS_BROKEN:
    'Testy tego zadania same mają błąd, więc nie da się ich uruchomić. Powiedz o tym prowadzącemu.',
  TASK_TESTS_TOO_LARGE:
    'Testy tego zadania mają za dużo danych, więc nie da się ich uruchomić. Powiedz o tym prowadzącemu.',
  RANKING_REFERENCE_REJECTED:
    'Sprawdź, czy wzorzec przechodzi wszystkie testy.',
  RANKING_TESTS_TOO_LARGE:
    'Testy mają za dużo danych. Razem mieści się w nich ok. miliona losowych liczb, a w oczekiwanych wynikach ok. 250 tysięcy. Zmniejsz największe tablice albo usuń część dużych testów.',
  RANKING_REFERENCE_TOO_SLOW:
    'Wzorzec działa za długo: na wszystkie testy razem może mieć najwyżej 5 s, żeby uczestnicy mieli zapas. Zmniejsz testy albo usuń najwolniejszy wzorzec.',
  RANKING_RUNNER_UNAVAILABLE:
    'Serwer, który mierzy czasy, jest zajęty lub niedostępny.',
  RANKING_DISABLED: 'Ranking szybkości jest teraz wyłączony.',
  RATE_LIMIT_EXCEEDED:
    'Za dużo prób w krótkim czasie. Odczekaj chwilę i spróbuj ponownie.',
  SUBMISSION_ACCESS_DENIED: 'To rozwiązanie należy do innego uczestnika.',
  RANKING_TESTS_REQUIRED:
    'To zadanie nie ma testów, na których można zmierzyć czas. Dodaj je w zadaniu.',
  RANKING_ALREADY_STARTED: 'Wzorzec można zapisać tylko przed startem sesji.',
  RANKING_FORBIDDEN:
    'Ranking jest dostępny dla członków lobby, a wzorzec ustawia prowadzący.',
  PUBLIC_TESTS_NOT_CONFIGURED: 'To zadanie nie ma testów publicznych.',
  TASK_VERSION_MISMATCH:
    'Zadanie zostało zaktualizowane. Odśwież stronę przed ponownym uruchomieniem testów.',
  TASK_NOT_FOUND: 'Nie znaleziono tego zadania.',
  TASK_ACCESS_DENIED: 'Możesz edytować tylko własne zadania.',
  TASK_NOT_JAVA:
    'To zadanie nie ma wersji w Javie, więc nie da się go tu edytować.',
  INVALID_TASK_FILES:
    'Sprawdź pliki zadania: potrzebny jest plik do edycji i plik testów.',
  INVALID_JAVA_REFERENCES:
    'Sprawdź wzorce: jeden musi być punktem odniesienia, każdy potrzebuje nazwy, a zmieniać można tylko pliki do edycji.',
  LOBBY_FULL: 'W lobby zabrakło wolnych miejsc.',
  LOBBY_NOT_FOUND: 'Nie znaleziono tego lobby.',
  LOBBY_TASK_NOT_FOUND: 'Nie znaleziono tego zadania w lobby.',
  LOBBY_HOST_REQUIRED: 'To może zrobić tylko prowadzący lobby.',
  LOBBY_NOT_ACTIVE: 'Sesja nie jest aktywna.',
  LOBBY_NOT_WAITING: 'Ta sesja już się zaczęła albo skończyła.',
  LOBBY_ALREADY_STARTED: 'Ta sesja już się zaczęła.',
  LOBBY_TIME_LIMIT: 'Sesja może trwać razem najwyżej 4 godziny.',
  LOBBY_NOT_FINISHED: 'Rozwiązania będą dostępne po zakończeniu sesji.',
  LOBBY_PARTICIPANT_REQUIRED: 'Rozwiązanie może oddać tylko uczestnik lobby.',
  TASK_ALREADY_SUBMITTED: 'To rozwiązanie zostało już oddane.',
  INCOMPLETE_SUBMISSION:
    'Aby oddać rozwiązanie, prześlij wszystkie edytowalne pliki.',
  INVALID_RUN_FILES: 'Sprawdź ścieżki i rozmiary plików rozwiązania.',
  SUBMISSION_NOT_FOUND: 'Nie znaleziono rozwiązania w tym lobby.',
  LOBBY_ACCESS_DENIED: 'Dołącz do lobby, aby je otworzyć.',
  SESSION_REJECTED: 'Twoje logowanie wygasło. Zaloguj się ponownie.',
  UNAUTHORIZED: 'Zaloguj się ponownie, aby kontynuować.',
  FORBIDDEN: 'Nie masz dostępu do tej części.',
  INVALID_JOIN_CODE: 'Kod zaproszenia ma osiem liter lub cyfr.',
  ISOLATED_TESTS_REQUIRED:
    'Testy tego zadania są w starym formacie, więc nie przyjmuje ono rozwiązań. Prowadzący musi poprawić zadanie i utworzyć nowe lobby.',
  INVALID_JAVA_PUBLIC_TESTS:
    'Sprawdź testy publiczne: potrzebny jest plik testów i przypadki o różnych identyfikatorach.',
  INVALID_JAVA_HIDDEN_TESTS:
    'Sprawdź testy ukryte: potrzebny jest plik testów i najwyżej 200 przypadków o różnych identyfikatorach.',
  PAYLOAD_TOO_LARGE: 'Pliki są za duże. Zmniejsz je i spróbuj ponownie.',
  INVALID_REQUEST_BODY:
    'Serwer nie przyjął tej treści. Najczęściej plik ma ponad 256 KiB: zmniejsz go i spróbuj ponownie.',
  VALIDATION_ERROR: 'Sprawdź wpisane dane i spróbuj ponownie.',
  INVALID_RESPONSE: 'Serwer zwrócił odpowiedź w nieoczekiwanym formacie.',
};

/**
 * What a person reads when something failed. A problem not known here gets a general sentence:
 * the server's own message is in English and meant for its makers.
 */
export function lobbyError(error: unknown) {
  // What is wrong with the lecturer's own tests only the test server can say: which case, which line.
  if (error instanceof ApiError && error.code === 'RANKING_TESTS_BROKEN')
    return error.message === error.code
      ? 'Testy tego zadania mają błąd.'
      : error.message;
  const known = error instanceof ApiError && errorLabels[error.code];
  if (known) return known;
  return error instanceof ApiError && error.status >= 500
    ? 'Serwer jest chwilowo niedostępny. Spróbuj ponownie za chwilę.'
    : 'Nie udało się wykonać operacji. Spróbuj ponownie.';
}
