import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { FormEvent, ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useLocation, useSearchParams } from 'react-router-dom';
import { HistoryMove } from '../../app/historyMove';
import { useTransitionNavigate } from '../../app/pageTransition';
import { focusInView, stopGlide } from '../../app/scrollToSection';
import { taskMorph } from '../../app/pages/profile/taskMorph';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { FormField } from '../../shared/components/FormField';
import { Icon } from '../../shared/components/Icon';
import { isJavaSourcePath } from '../workspace/javaSourcePath';
import {
  formatTaskDescription,
  maxTaskDescriptionLength,
  parseTaskDescription,
  type TaskDescriptionSections,
} from '../workspace/formatTaskDescription';
import { useFirstField } from './firstField';
import {
  canAnimate,
  measureFlow,
  moveTiming,
  playFlow,
  keepPlace,
  playResize,
  resizeLeft,
} from './flowMotion';
import { javaExample, javaExampleSections } from './javaExample';
import {
  inferJavaTests,
  javaMethodLabel,
  javaMethodParameters,
  misnamedClass,
} from './inferJavaTests';
import { mergeCodeParameters } from './taskParameters';
import {
  designedClass,
  maxJavaFileBytes,
  maxJavaProjectBytes,
} from './javaTaskConfig';
import { JavaTestSettings } from './JavaTestSettings';
import { TaskReferences } from './TaskReferences';
import {
  defaultReferenceDrafts,
  isReferenceFilled,
  referenceDrafts as savedReferenceDrafts,
  referencesForSave,
  type ReferenceDraft,
} from './referenceDrafts';
import {
  lobbyApi,
  positiveId,
  type EditableTask,
  type JavaTaskInput,
  type FileRole,
} from './lobbyApi';
import { SessionEstimateHint } from './CapacityHints';
import {
  minuteLimits,
  rememberSession,
  seatLimits,
  sessionDefaults,
  type TaskSource,
  type TaskStart,
} from './sessionDefaults';
import { fileRoleTags } from './javaFileImport';
import { ChoiceTrack, SegmentedChoice } from './ChoiceTrack';
import {
  maxSessionTasks,
  taskErrorId,
  WizardTaskPicker,
} from './WizardTaskPicker';
import { TaskDescriptionFields } from './TaskDescriptionFields';
import {
  findExampleGap,
  isExampleFilled,
  writtenSections,
} from './taskExamples';
import {
  TaskProjectEditor,
  type ProjectFile,
  type TaskProjectEditorHandle,
} from './TaskProjectEditor';
import { forgetTaskAhead } from './taskAhead';
import { taskListAnew } from './taskListAhead';
import {
  answerLost,
  lobbyMadeAlready,
  sameContent,
  taskSavedAlready,
} from './savedAlready';
import { useLobbyAction, useLobbyResource } from './useLobbyRequest';
import {
  forgetWizardDraft,
  lobbyDraftKey,
  readWizardDraft,
  wizardContent,
  wizardDraftKey,
  writeWizardDraft,
  type WizardDraft,
} from './wizardDraft';
import { useSession } from '../auth/session';
import {
  javaEditorModule,
  loadJavaEditor,
  loadJavaEditorAhead,
} from '../workspace/javaEditorAhead';
import { whenSettled } from '../workspace/whenIdle';
import { textMark } from '../workspace/workspaceDrafts';
import '../workspace/workspace.css';
import './lobby.css';
import './create-lobby.css';
import './create-fresh.css';
import './create-wizard.css';

const initialJava = javaExample.languages[0];

/** The parts of a task where a problem is shown (each step's own place). */
type SectionId =
  'create-session' | 'create-description' | 'create-project' | 'create-checks';

/** The lobby wizard's steps (CreateLobbyPage in the lobby section). */
type StepId =
  'session' | 'task' | 'description' | 'project' | 'checks' | 'review';

/** Where a problem is shown: a section, or the wizard's step choosing the task. */
type ErrorPlace = SectionId | 'create-task';

/** How long the step shown goes out before the next one comes in (ms). */
const stepLeave = 100;

const errorPlaces: Record<Exclude<StepId, 'review'>, ErrorPlace> = {
  session: 'create-session',
  task: 'create-task',
  description: 'create-description',
  project: 'create-project',
  checks: 'create-checks',
};

function exampleFiles() {
  return initialJava.files.map((file, key) => ({ ...file, key }));
}

function editableFields(task: EditableTask) {
  return {
    ...parseTaskDescription(task.description),
    files: task.files.map((file, key) => ({ ...file, key })),
    method: task.method && javaMethodLabel(task.method),
  };
}

/** Each wizard step asks one thing; under it, one line on what it is for. */
const stepTexts: Record<StepId, { question: string; lead: string }> = {
  session: {
    question: 'Ustaw sesję',
    lead: 'Nazwa, liczba miejsc i czas na rozwiązanie.',
  },
  task: {
    question: 'Nad czym będą pracować uczestnicy?',
    lead: 'Napisz nowe zadanie albo użyj zapisanego wcześniej.',
  },
  description: {
    question: 'Opisz zadanie',
    lead: 'Tak, jak uczestnik przeczyta je obok kodu w edytorze.',
  },
  project: {
    question: 'Dodaj pliki projektu',
    lead: 'Kod startowy i testy. Rola pliku mówi, co uczestnik może z nim zrobić.',
  },
  checks: {
    question: 'Sprawdź testy i ranking',
    lead: 'Czym sprawdzimy rozwiązania i z czym porównamy ich szybkość.',
  },
  review: {
    question: 'Wszystko gotowe?',
    lead: 'Sprawdź, co powstanie. Każdą część zmienisz jednym kliknięciem.',
  },
};

/** A saved task changed: its files are there already (nothing to add first). */
const editProject = {
  question: 'Pliki projektu',
  lead: stepTexts.project.lead,
};

/** A saved task changed: the last step checks what is saved. */
const editReview = {
  question: 'Zapisać zmiany?',
  lead: 'Sprawdź, co zapiszesz. Każdą część zmienisz jednym kliknięciem.',
};

/** „Nowe zadanie” in the profile (no lobby): its first step is only where to start from. */
const taskOnlyStart = {
  question: 'Od czego zaczniesz?',
  lead: 'Przykład pokazuje, jak zbudować zadanie: pliki, testy i treść.',
};

/**
 * Every step of the wizard; with a saved task the three of writing one fold away. The code comes
 * before the text: the method, its parameters and types in the text are read from the code (and
 * the method picked with the tests), so they are already there, not filled in from a later step.
 */
const wizardCatalog: readonly { id: StepId; label: string; name: string }[] = [
  { id: 'session', label: 'Sesja', name: 'Sesja' },
  { id: 'task', label: 'Zadanie', name: 'Zadanie' },
  { id: 'project', label: 'Pliki', name: 'Pliki projektu' },
  { id: 'checks', label: 'Testy', name: 'Testy i ranking' },
  { id: 'description', label: 'Treść', name: 'Treść zadania' },
  { id: 'review', label: 'Przegląd', name: 'Przegląd' },
];
const writingSteps: readonly StepId[] = ['project', 'checks', 'description'];

const taskStarts: readonly { value: TaskStart; label: string }[] = [
  { value: 'example', label: 'Przykładowe zadanie' },
  { value: 'blank', label: 'Puste zadanie' },
];

/** The same files (path, role, code), whatever their keys. */
function sameFiles(
  left: readonly { path: string; type: string; content: string }[],
  right: readonly { path: string; type: string; content: string }[],
) {
  return (
    left.length === right.length &&
    left.every(
      (file, index) =>
        file.path === right[index].path &&
        file.type === right[index].type &&
        file.content === right[index].content,
    )
  );
}

/** One click for the usual sizes and lengths (any other after „Inna”, typed or stepped). */
const seatPresets = [2, 5, 10, 15, 20];
const minutePresets = [15, 30, 45, 60, 90];

/** What the first step can lack, each said by its own field. */
const sessionMessages = {
  name: 'Wpisz nazwę lobby.',
  seats: 'Wpisz liczbę od 2 do 20.',
  minutes: 'Wpisz od 5 do 120 minut.',
} as const;

/** Polish plural: „1 plik”, „2 pliki”, „5 plików” (the same for patterns). */
function plural(count: number, one: string, few: string, many: string) {
  if (count === 1) return one;
  const last = count % 10;
  const tens = count % 100;
  return last >= 2 && last <= 4 && (tens < 12 || tens > 14) ? few : many;
}

/** Polish plural of people for 2–20 seats: „2 osoby”, „5 osób”. */
function seatsUnit(count: number) {
  return count >= 2 && count <= 4 ? 'osoby' : 'osób';
}

/** The seats the grading estimate counts: the field kept within 2–20 while it is typed. */
function seatCount(value: string) {
  const seats = Math.round(Number(value));
  return value.trim() && Number.isFinite(seats)
    ? Math.min(20, Math.max(2, seats))
    : 2;
}

/** The method in the code as one text: anything the task's description takes from it. */
function methodKey(found: ReturnType<typeof javaMethodParameters>) {
  if ('missing' in found) return '';
  const { method, returnType, parameters } = found;
  return [
    returnType,
    javaMethodLabel(method),
    ...parameters.map(({ type, name }) => type + ' ' + name),
  ].join(' ');
}

/**
 * What a new task has under its text: a method without code to fill it from yet (one empty
 * parameter) and one example to write, open at once (left empty, it is not saved nor shown).
 */
function blankSections(): TaskDescriptionSections {
  return {
    parameters: [{ id: 1, name: '', type: '', description: '' }],
    examples: [{ id: 1, input: '', output: '', explanation: '' }],
  };
}

type Props = {
  mode?: 'task' | 'lobby';
  /**
   * A new task (mode="task") starts from the built-in example instead of empty, as the first
   * lobby does. Stands in for „Wstaw przykład” until examples come back.
   */
  example?: boolean;
  /** A saved task to edit; only used with mode="task". */
  task?: EditableTask;
};

/** The task's title the link to the wizard came with. */
function titleFrom(linked: unknown) {
  const title = (linked as { taskTitle?: unknown } | null)?.taskTitle;
  return typeof title === 'string' ? title : undefined;
}

/**
 * The wizard of a lobby or a task. What was left unfinished in this tab comes back as it was
 * (wizardDraft.ts), with a word about it and a way to start over, which can be undone too.
 */
export default function CreateLobbyPage(props: Props) {
  const session = useSession();
  const [query] = useSearchParams();
  const byHistory = useContext(HistoryMove);
  const { state: linked } = useLocation();
  const [draftKey] = useState(() => {
    if (session.status !== 'authenticated') return undefined;
    const chosen = positiveId(query.get('task') ?? undefined);
    const user = session.user.id;
    if (props.mode !== 'task') return lobbyDraftKey(user, chosen ?? undefined);
    return wizardDraftKey(
      user,
      props.task ? `task ${props.task.id}` : 'new task',
    );
  });
  const [form, setForm] = useState<{
    round: number;
    draft?: WizardDraft;
    dropped?: WizardDraft;
    /** Read anew: the saved task was changed elsewhere since this page was opened. */
    task?: EditableTask;
  }>(() => {
    const draft = readWizardDraft(draftKey);
    const chosen = positiveId(query.get('task') ?? undefined);
    // „Użyj w lobby” at a task: what was left unfinished comes back, but with that very task, also
    // when another one was picked in the wizard since. Only the button says so: coming back from
    // signing in anew has the same address, and what was picked since stands.
    const other =
      draft &&
      chosen &&
      props.mode !== 'task' &&
      !byHistory &&
      titleFrom(linked) !== undefined &&
      !(draft.source === 'saved' && draft.selected.includes(chosen));
    return {
      round: 0,
      draft: other
        ? {
            ...draft,
            source: 'saved',
            selected: [chosen],
            pickedTitles: { [chosen]: titleFrom(linked) ?? '' },
          }
        : draft,
    };
  });
  return (
    <Wizard
      key={form.round}
      {...props}
      task={form.task ?? props.task}
      draftKey={draftKey}
      draft={form.draft}
      restarted={form.round > 0}
      onStartOver={(dropped) => {
        forgetWizardDraft(draftKey);
        setForm(({ round, task }) => ({ round: round + 1, dropped, task }));
      }}
      onNewer={(dropped, task) => {
        forgetWizardDraft(draftKey);
        setForm(({ round }) => ({ round: round + 1, dropped, task }));
      }}
      onBringBack={
        form.dropped &&
        (() =>
          setForm(({ round, dropped, task }) => ({
            round: round + 1,
            draft: dropped,
            task,
          })))
      }
    />
  );
}

/**
 * Scrolled past the step bar (or it would be, with the page cut short by so much), the page comes
 * back up to it; false when it was in sight.
 */
function backToStepBar(bar: HTMLElement | null, cut = 0) {
  const barAt = bar?.getBoundingClientRect().top ?? 0;
  const header =
    parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue(
        '--sticky-header-height',
      ),
    ) || 0;
  if (barAt - cut >= header) return false;
  window.scrollTo({
    top: barAt + window.scrollY - header - 16,
    behavior: 'instant',
  });
  return true;
}

function Wizard({
  mode = 'lobby',
  task,
  example = false,
  draftKey,
  draft,
  restarted,
  onStartOver,
  onNewer,
  onBringBack,
}: Props & {
  draftKey?: string;
  /** What was left unfinished: the wizard starts from it. */
  draft?: WizardDraft;
  /** Started over, or brought back, on the page already open. */
  restarted: boolean;
  onStartOver: (dropped: WizardDraft) => void;
  /** The version of the task saved elsewhere, instead of this form. */
  onNewer: (dropped: WizardDraft, task: EditableTask) => void;
  onBringBack?: () => void;
}) {
  const morphTo = useTransitionNavigate();
  const [query] = useSearchParams();
  const preselected = positiveId(query.get('task') ?? undefined);
  const taskOnly = mode === 'task';
  const editTask = taskOnly ? task : undefined;
  const editing = editTask !== undefined;
  const saveHintId = useId();
  const formId = useId();
  const [initial] = useState(() => editTask && editableFields(editTask));
  const [name, setName] = useState(draft?.name ?? '');
  const [defaults] = useState(sessionDefaults);
  const [maxParticipants, setMaxParticipants] = useState(
    draft?.seats ?? String(defaults.seats),
  );
  const [durationMinutes, setDurationMinutes] = useState(
    draft?.minutes ?? String(defaults.minutes),
  );
  const startFromExample = taskOnly ? example : defaults.start === 'example';
  const [title, setTitle] = useState(
    draft?.title ??
      (editTask ? editTask.title : startFromExample ? javaExample.title : ''),
  );
  const [overview, setOverview] = useState(
    draft?.overview ??
      initial?.overview ??
      (startFromExample ? javaExample.description : ''),
  );
  const [descriptionSections, setDescriptionSections] =
    useState<TaskDescriptionSections>(
      draft?.sections ??
        initial?.sections ??
        (startFromExample ? javaExampleSections : blankSections),
    );
  const [method, setMethod] = useState<string | undefined>(
    draft ? draft.method : initial?.method,
  );
  const [files, setFiles] = useState<ProjectFile[]>(
    () =>
      draft?.files ??
      initial?.files ??
      (startFromExample ? exampleFiles() : []),
  );
  const [draftRevision, setDraftRevision] = useState(0);
  // Speed-ranking references, saved with the task; none to start with (added on request).
  const [references, setReferences] = useState<ReferenceDraft[]>(
    () =>
      draft?.references ??
      (editTask && initial
        ? savedReferenceDrafts(editTask.references, initial.files)
        : defaultReferenceDrafts()),
  );
  const [importing, setImporting] = useState(false);
  const [formError, setFormError] = useState<{
    section: ErrorPlace;
    message: string;
  }>();
  /** The wizard's step on screen (the lobby section: one step at a time). */
  const [stepId, setStepId] = useState<StepId>(
    wizardCatalog.find(({ id }) => id === draft?.step)?.id ??
      (mode === 'task' ? (task ? 'project' : 'task') : 'session'),
  );
  /** Where a new task starts (step 2): the example, or nothing. */
  const [start, setStart] = useState<TaskStart>(
    draft?.start ?? (startFromExample ? 'example' : 'blank'),
  );
  /**
   * The task as it was when another start replaced the author's own changes: „Cofnij” brings it
   * back (undo rather than asking first). Gone as soon as anything else happens.
   */
  const [replaced, setReplaced] = useState<{
    start: TaskStart;
    title: string;
    overview: string;
    sections: TaskDescriptionSections;
    method: string | undefined;
    files: ProjectFile[];
    references: ReferenceDraft[];
  }>();
  const [taskId, setTaskId] = useState(draft?.taskId);
  const [source, setSource] = useState<TaskSource>(
    draft?.source ??
      (taskOnly ? 'new' : preselected ? 'saved' : defaults.source),
  );
  /** „Wybierz z moich zadań” stands there only because the last lobby had it. */
  const [remembered, setRemembered] = useState(
    source === 'saved' && !preselected && !draft,
  );
  /** The chosen pill: changes at once, while the form follows after its transition. */
  const [choice, setChoice] = useState(source);
  const pageRef = useRef<HTMLElement>(null);
  const switching = useRef(false);
  const [selected, setSelected] = useState<number[]>(
    draft?.selected ?? (preselected ? [preselected] : []),
  );
  /** The chosen tasks' titles for the last step: from the list, or with the link here. */
  const { state: linked } = useLocation();
  const [pickedTitles, setPickedTitles] = useState<Record<number, string>>(
    () =>
      draft?.pickedTitles ??
      (preselected ? { [preselected]: titleFrom(linked) ?? '' } : {}),
  );
  /** The page of the list of saved tasks: the one the choice was made on, also after other steps. */
  const [taskPage, setTaskPage] = useState(0);
  // The saved tasks are asked for as the wizard opens: the tile says how many there are and
  // the list is there as soon as it is chosen.
  const readOwned = useCallback(
    async (signal: AbortSignal) =>
      taskOnly ? undefined : lobbyApi.ownedTasks(0, signal),
    [taskOnly],
  );
  const owned = useLobbyResource(readOwned);
  const savedTasks = owned.data?.tasks.filter(({ languages }) =>
    languages.includes('JAVA'),
  );
  const savedCount =
    (owned.data?.totalPages ?? 0) > 1 ? owned.data?.total : savedTasks?.length;
  // Nothing saved here after all (another account, all of them deleted): a new task.
  if (remembered && savedCount === 0) {
    setRemembered(false);
    setSource('new');
    setChoice('new');
  }
  // Left while the lobby is being made, it is made all the same: the server has it already.
  const action = useLobbyAction({ outlives: true });
  const errorOutput = useRef<HTMLDivElement>(null);
  /** The saved task was changed elsewhere since this form of it was opened. */
  const [conflict, setConflict] = useState<{
    mark: string;
    task: EditableTask;
  }>();
  /** The version the author has said to save over. */
  const overwrites = useRef<string>(undefined);
  /** What was asked for and never answered: looked for on the server before it is asked for again. */
  const lost = useRef<{
    task?: string;
    lobby?: string;
    /** Saves of the edited task: the server may have any of them. */
    edits: JavaTaskInput[];
  }>({ edits: [] });
  /** The lobbies there were before this one was asked for; null: not known in time. */
  const lobbiesBefore = useRef<ReadonlySet<number> | null>(undefined);
  const hasPublic = files.some(({ type }) => type === 'VISIBLE_TEST');
  const hasHidden = files.some(({ type }) => type === 'HIDDEN_TEST');
  const inference = useMemo(
    () => inferJavaTests(files, method),
    [files, method],
  );
  const codeParameters = useMemo(
    () => javaMethodParameters(files, method),
    [files, method],
  );
  const wholeClass =
    inference.method?.methodName === designedClass
      ? inference.method.className
      : undefined;
  const description = formatTaskDescription(
    overview,
    // Words about one method, the example's too, say nothing true of a whole class.
    wholeClass
      ? {
          examples: descriptionSections.examples,
          constraints: descriptionSections.constraints,
        }
      : descriptionSections,
  );
  const creatingTask = source === 'new' && taskId === undefined;

  // The method is the one in the code: its name, return type and parameters follow the
  // files (the author only describes them). What was written about a parameter stays with
  // it; without the method yet they wait empty, and a parameter added before keeps its
  // description for the first parameter of the code.
  const codeMethod = 'missing' in codeParameters ? undefined : codeParameters;
  const codeKey = wholeClass
    ? 'class ' + wholeClass
    : methodKey(codeParameters);
  const [syncedCode, setSyncedCode] = useState(() =>
    // An unfinished wizard back on its files: the code in it may be half-typed too.
    draft?.step === 'project' ? 'unfinished' : undefined,
  );
  /** The method the description is about, and what was written about the others tried before it. */
  const [described, setDescribed] = useState<string>();
  const [wordsAside, setWordsAside] = useState<
    Record<string, Pick<TaskDescriptionSections, 'parameters' | 'output'>>
  >({});
  /** The example's own words were put away, as the code got another method than the example's. */
  const [exampleAside, setExampleAside] = useState(false);
  /** Which of its title and text went away with them. */
  const [exampleTextAside, setExampleTextAside] = useState<{
    title: boolean;
    overview: boolean;
  }>();
  // Not while the code is being written: a half-typed method has no parameters, or other names,
  // and their descriptions would go. Leaving that step brings the finished one here.
  const writingCode = stepId === 'project' && syncedCode !== undefined;
  if (creatingTask && codeKey !== syncedCode && !writingCode) {
    setSyncedCode(codeKey);
    // What the example says about its method does not stay under another one, and is there again
    // with its own. While the code names no method (or two to choose from) nothing goes.
    const written = writtenSections(descriptionSections);
    const exampleMethod =
      codeKey === methodKey(javaMethodParameters(exampleFiles()));
    const otherCode =
      (codeMethod || wholeClass) !== undefined && !exampleMethod;
    const putAside =
      otherCode && written === writtenSections(javaExampleSections);
    const bringBack = exampleAside && exampleMethod && !written;
    if (putAside || bringBack) setExampleAside(putAside);
    // Nor its title and text, as far as nobody touched them: they are about the example alone.
    if (otherCode) {
      const mine = {
        title: title === javaExample.title,
        overview: overview === javaExample.description,
      };
      if (mine.title) setTitle('');
      if (mine.overview) setOverview('');
      if (mine.title || mine.overview) setExampleTextAside(mine);
    } else if (exampleMethod && exampleTextAside) {
      if (exampleTextAside.title && !title.trim()) setTitle(javaExample.title);
      if (exampleTextAside.overview && !overview.trim())
        setOverview(javaExample.description);
      setExampleTextAside(undefined);
    }
    // Another method picked while the one described is still in the code: each keeps its own words.
    // (Gone from the code, it was only renamed, and they go on with it.)
    const label = codeMethod && javaMethodLabel(codeMethod.method);
    const another =
      label !== undefined &&
      described !== undefined &&
      label !== described &&
      inference.methods.some((item) => javaMethodLabel(item) === described);
    if (label !== undefined && label !== described) setDescribed(label);
    if (another)
      setWordsAside({
        ...wordsAside,
        [described]: {
          parameters: descriptionSections.parameters,
          output: descriptionSections.output,
        },
      });
    setDescriptionSections((sections) => {
      const current = putAside
        ? blankSections()
        : bringBack
          ? javaExampleSections
          : another
            ? {
                ...sections,
                parameters: wordsAside[label]?.parameters ?? [],
                output: wordsAside[label]?.output ?? '',
              }
            : sections;
      return codeMethod
        ? {
            ...current,
            methodName: codeMethod.method.methodName,
            returnType: codeMethod.returnType,
            parameters: mergeCodeParameters(
              current.parameters ?? [],
              codeMethod.parameters,
            ),
          }
        : {
            ...current,
            methodName: '',
            returnType: '',
            parameters: (current.parameters ?? []).map((parameter) => ({
              ...parameter,
              name: '',
              type: '',
            })),
          };
    });
  }

  useEffect(() => {
    if (!formError) return;
    const message = document.getElementById(taskErrorId);
    // In the list of tasks the first one takes the focus, with the message in view above it.
    const task = document.querySelector<HTMLElement>(
      '.wizard-tasks[aria-invalid="true"] input',
    );
    if (task) {
      task.focus({ preventScroll: true });
      message?.scrollIntoView({ block: 'nearest' });
      return;
    }
    // A field that says what it lacks takes the focus itself; otherwise the message above.
    focusInView(
      document.querySelector<HTMLElement>(
        '.wizard-step :is(input, textarea)[aria-invalid="true"]',
      ) ?? message,
    );
  }, [formError]);

  useEffect(() => {
    if (action.error || conflict) focusInView(errorOutput.current);
  }, [action.error, conflict]);

  // Only patterns with code count: empty ones are not saved.
  const patterns = references.filter((draft) =>
    isReferenceFilled(draft, files),
  ).length;
  /** The built-in example with nothing changed in it, in any step. */
  const exampleAsGiven =
    start === 'example' &&
    title === javaExample.title &&
    overview === javaExample.description &&
    writtenSections(descriptionSections) ===
      writtenSections(javaExampleSections) &&
    sameFiles(files, exampleFiles()) &&
    !patterns;

  /** „Od czego zaczniesz?”: the example or an empty task; the author's own changes can be brought back. */
  function chooseStart(next: TaskStart) {
    if (next === start) return;
    const untouched =
      start === 'example'
        ? exampleAsGiven
        : !title.trim() &&
          !overview.trim() &&
          !files.length &&
          !writtenSections(descriptionSections) &&
          !patterns;
    setReplaced(
      // Nothing of their own to lose here: what was replaced before can still be brought back.
      untouched
        ? replaced
        : {
            start,
            title,
            overview,
            sections: descriptionSections,
            method,
            files,
            references,
          },
    );
    setStart(next);
    resetTask(next === 'example');
  }

  function undoStart() {
    if (!replaced) return;
    setStart(replaced.start);
    setTitle(replaced.title);
    setOverview(replaced.overview);
    setDescriptionSections(replaced.sections);
    setSyncedCode(undefined);
    setMethod(replaced.method);
    setFiles(replaced.files);
    setReferences(replaced.references);
    setDraftRevision((current) => current + 1);
    // Its editor is made again in the next free moment, not inside this click.
    setProjectKept(false);
    setReplaced(undefined);
    // „Cofnij” goes away with its note: the focus moves to the start that is back.
    window.requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('input[name="task-start"]:checked')
        ?.focus({ preventScroll: true }),
    );
  }

  function resetTask(withExample: boolean) {
    setTitle(withExample ? javaExample.title : '');
    setOverview(withExample ? javaExample.description : '');
    setDescriptionSections(withExample ? javaExampleSections : blankSections());
    setSyncedCode(undefined);
    setExampleAside(false);
    setMethod(undefined);
    setFiles(withExample ? exampleFiles() : []);
    setReferences(defaultReferenceDrafts());
    setDraftRevision((current) => current + 1);
    setProjectKept(false);
    setFormError(undefined);
  }

  // The saved tasks load after the list appears: the frame grows with them smoothly too.
  useEffect(() => {
    if (source !== 'saved') return;
    const settings =
      pageRef.current?.querySelector<HTMLElement>('#create-session');
    const picker = settings?.querySelector<HTMLElement>('.lobby-task-picker');
    if (
      !settings ||
      !picker ||
      !canAnimate(settings) ||
      typeof ResizeObserver === 'undefined'
    )
      return;
    let height = picker.offsetHeight;
    const observer = new ResizeObserver(() => {
      const grown = picker.offsetHeight - height;
      height = picker.offsetHeight;
      if (grown < 0.5) return;
      const radius = getComputedStyle(settings).borderTopLeftRadius;
      settings.animate(
        [
          { clipPath: `inset(0 0 ${grown}px 0 round ${radius})` },
          { clipPath: `inset(0 0 0 0 round ${radius})` },
        ],
        moveTiming,
      );
    });
    observer.observe(picker);
    return () => observer.disconnect();
  }, [source]);

  /**
   * Switches between a new task and saved tasks without a jump. What goes away fades out
   * first; then everything slides to its new place (the lobby settings stay and only move),
   * the settings frame grows or shrinks with the task list, what comes in rises into place
   * and the hint under the save button fades in with its new text.
   */
  function chooseSource(next: TaskSource) {
    setRemembered(false);
    setFormError(undefined);
    setReplaced(undefined);
    if (switching.current || next === choice) return;
    setChoice(next);
    const page = pageRef.current;
    const settings = page?.querySelector<HTMLElement>('#create-session');
    if (!page || !settings || !canAnimate(page)) {
      setSource(next);
      return;
    }
    switching.current = true;
    const fade: KeyframeAnimationOptions = {
      duration: 180,
      easing: 'ease',
      fill: 'forwards',
    };
    const radius = getComputedStyle(settings).borderTopLeftRadius;
    const clip = (bottom: number) => `inset(0 0 ${bottom}px 0 round ${radius})`;
    const picker = settings.querySelector<HTMLElement>('.lobby-task-picker');
    const leaving =
      next === 'saved'
        ? [
            ...page.querySelectorAll<HTMLElement>(
              '.create-nav, .create-template-actions',
            ),
            ...[
              ...page.querySelectorAll<HTMLElement>('.create-form-main > *'),
            ].filter((element) => element !== settings),
          ]
        : picker
          ? [picker]
          : [];
    const hint = document.getElementById(saveHintId);
    const animations = [...leaving, ...(hint ? [hint] : [])].map((element) =>
      element.animate([{ opacity: 1 }, { opacity: 0 }], fade),
    );
    // The task list folds away together with the bottom of its frame.
    if (picker && next === 'new') {
      const gap =
        parseFloat(getComputedStyle(picker.parentElement ?? picker).rowGap) ||
        0;
      animations.push(
        settings.animate(
          [
            { clipPath: clip(0) },
            { clipPath: clip(picker.offsetHeight + gap) },
          ],
          fade,
        ),
      );
    }
    void Promise.allSettled(animations.map(({ finished }) => finished)).then(
      () => {
        const tops = measureFlow(settings);
        const height = settings.offsetHeight;
        flushSync(() => setSource(next));
        for (const animation of animations) animation.cancel();
        if (tops) playFlow(settings, tops);
        // The frame grows with the task list: its bottom edge slides down.
        const grown = settings.offsetHeight - height;
        if (grown > 0.5) {
          settings.animate(
            [{ clipPath: clip(grown) }, { clipPath: clip(0) }],
            moveTiming,
          );
        }
        hint?.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 260,
          easing: 'ease',
        });
        switching.current = false;
      },
    );
  }

  /** Which field of the first step lacks something (the first from the top). */
  function sessionProblem(): keyof typeof sessionMessages | undefined {
    const participants = Number(maxParticipants);
    const minutes = Number(durationMinutes);
    if (!name.trim()) return 'name';
    if (
      !maxParticipants.trim() ||
      !Number.isInteger(participants) ||
      participants < seatLimits.min ||
      participants > seatLimits.max
    )
      return 'seats';
    if (
      !durationMinutes.trim() ||
      !Number.isInteger(minutes) ||
      minutes < minuteLimits.min ||
      minutes > minuteLimits.max
    )
      return 'minutes';
    return undefined;
  }

  /** What a step still lacks, in words (undefined: nothing; steps not in play: nothing). */
  function checkStep(step: Exclude<StepId, 'review'>): string | undefined {
    switch (step) {
      case 'session': {
        if (taskOnly) return undefined;
        const problem = sessionProblem();
        return problem && sessionMessages[problem];
      }
      case 'task':
        if (!taskOnly && source === 'saved' && !selected.length)
          return 'Wybierz co najmniej jedno zadanie.';
        return undefined;
      case 'description':
        if (!creatingTask) return undefined;
        if (!title.trim() || !overview.trim())
          return 'Wpisz tytuł i opis zadania.';
        if (description.length > maxTaskDescriptionLength)
          return 'Opis i sekcje łącznie mogą mieć do 20 000 znaków.';
        return findExampleGap(descriptionSections, initial?.sections)?.message;
      case 'project': {
        if (!creatingTask) return undefined;
        if (
          !files.some(({ type }) => type === 'EDITABLE') ||
          (!hasPublic && !hasHidden)
        )
          return 'Dodaj plik do edycji i co najmniej jeden plik testów. Rolę zmienisz po wybraniu pliku w projekcie.';
        const paths = files.map(({ path }) => path.trim());
        if (
          !paths.every(isJavaSourcePath) ||
          new Set(paths.map((path) => path.toLowerCase())).size !== paths.length
        )
          return 'Każdy plik potrzebuje innej ścieżki względnej zakończonej na .java, np. src/Solution.java.';
        const encoder = new TextEncoder();
        const sizes = files.map(
          ({ content }) => encoder.encode(content).byteLength,
        );
        if (
          sizes.some((size) => size > maxJavaFileBytes) ||
          sizes.reduce((total, size) => total + size, 0) > maxJavaProjectBytes
        )
          return 'Limit to 256 KiB na plik i 2 MiB na projekt.';
        const misnamed = misnamedClass(files);
        if (misnamed)
          return `W pliku ${misnamed.fileName} jest klasa publiczna ${misnamed.className}, a w Javie muszą nazywać się tak samo. Zmień nazwę pliku na ${misnamed.className}.java albo nazwę klasy.`;
        return undefined;
      }
      case 'checks': {
        if (!creatingTask) return undefined;
        if (!inference.suites)
          return inference.error ?? 'Sprawdź pliki testów.';
        const saved = referencesForSave(references, files);
        if ('error' in saved) return saved.error;
        return undefined;
      }
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (importing || action.pending) return;
    setFormError(undefined);
    setConflict(undefined);
    const participants = Number(maxParticipants);
    const minutes = Number(durationMinutes);
    // Every step in order; the first that lacks something says so (in the wizard: opened).
    for (const step of [
      'session',
      'task',
      'project',
      'checks',
      'description',
    ] as const) {
      const message = checkStep(step);
      if (message) {
        setFormError({ section: errorPlaces[step], message });
        if (step !== stepId) noteLeaving();
        setStepId(step);
        return;
      }
    }

    let resolveTasks: (signal: AbortSignal) => Promise<number[] | undefined>;
    if (creatingTask) {
      const suites = inference.suites!;
      const saved = referencesForSave(references, files);
      if ('error' in saved) return;

      resolveTasks = async (signal) => {
        const input = {
          title: title.trim(),
          description,
          difficulty: 'EASY' as const,
          languages: [
            {
              language: 'JAVA' as const,
              files: files.map(({ path, type, content }) => ({
                path: path.trim(),
                type,
                content,
              })),
              ...suites,
              javaReferences: saved.references,
            },
          ],
        };
        if (editTask) {
          // Saving replaces the whole task: not over what was saved elsewhere since it was opened
          // here, unless the author says so.
          const now = await lobbyApi.taskForEdit(editTask.id, signal);
          signal.throwIfAborted();
          const mark = textMark(JSON.stringify(now));
          if (
            overwrites.current !== mark &&
            // An edit brought back is of the version it was made from, not of the one loaded now.
            (base !== taskNow || !sameContent(now, editTask)) &&
            !sameContent(now, input) &&
            !lost.current.edits.some((sent) => sameContent(now, sent))
          ) {
            setConflict({ mark, task: now });
            return undefined;
          }
          const id = await lobbyApi
            .updateTask(editTask, input, signal)
            .catch((failure) => {
              if (answerLost(failure)) lost.current.edits.push(input);
              throw failure;
            });
          forgetTaskAhead(editTask.id);
          return [id];
        }
        const sent = JSON.stringify(input);
        const id =
          (lost.current.task === sent
            ? await taskSavedAlready(input, signal)
            : undefined) ??
          (await lobbyApi.createTask(input, signal).catch((failure) => {
            if (answerLost(failure)) lost.current.task = sent;
            throw failure;
          }));
        signal.throwIfAborted();
        // Saved: a retry of the lobby alone will not save it again, nor one made after leaving. The
        // steps stay as they are until the lobby is there (or could not be made).
        if (!taskOnly) {
          savedTask.current = id;
          const saved = wizardContent(latestForm.current);
          latestForm.current = { ...latestForm.current, taskId: id };
          // Left before the answer: what was kept then does not know of it (unless the author has
          // been back and is at something else by now).
          const kept = left.current && draftKey && readWizardDraft(draftKey);
          if (kept && wizardContent(kept) === saved)
            writeWizardDraft(draftKey, { ...kept, taskId: id });
        }
        return [id];
      };
    } else {
      resolveTasks = async () => (source === 'saved' ? selected : [taskId!]);
    }

    const id = await action.submit(async (signal) => {
      const ids = await resolveTasks(signal);
      signal.throwIfAborted();
      if (!ids || taskOnly) return ids?.[0];
      const settings = {
        name: name.trim(),
        maxParticipants: participants,
        durationMinutes: minutes,
      };
      const sent = JSON.stringify([settings, ids]);
      const before = lobbiesBefore.current;
      lobbiesBefore.current ??= null;
      return (
        (before && lost.current.lobby === sent
          ? await lobbyMadeAlready(settings.name, before, signal)
          : undefined) ??
        lobbyApi.createLobby(settings, ids, signal).catch((failure) => {
          if (answerLost(failure)) lost.current.lobby = sent;
          throw failure;
        })
      );
    });
    if (id === undefined) {
      if (savedTask.current !== undefined) setTaskId(savedTask.current);
      return;
    }
    // Made: nothing is unfinished any more.
    finished.current = true;
    forgetWizardDraft(draftKey);
    if (!taskOnly)
      rememberSession({ seats: participants, minutes, source, start });
    if (left.current) return;
    // A task saved: back to the list, the panel turning into it (as „Moje zadania” there does).
    if (taskOnly) {
      await taskListAnew();
      if (!left.current)
        morphTo('/profile/tasks', { replace: true }, taskMorph);
    } else morphTo('/lobbies/' + id, { replace: true });
  }

  // The wizard: the steps in play (with a saved task, no writing one; for a task alone, no
  // session; changing a saved one, no start either), which one is open.
  const wizardSteps = wizardCatalog.filter(
    ({ id }) =>
      (creatingTask || !writingSteps.includes(id)) &&
      !(taskOnly && id === 'session') &&
      !(editing && id === 'task'),
  );
  const foundStep = wizardSteps.findIndex(({ id }) => id === stepId);
  // A step out of play (the task's steps after choosing a saved one): the task step instead.
  const stepIndex = foundStep >= 0 ? foundStep : 1;
  const step = wizardSteps[stepIndex];
  const nextStep = wizardSteps[stepIndex + 1];

  // Known before a lobby is asked for: should the answer be lost, the new one is told from these.
  const reviewing = step.id === 'review';
  useEffect(() => {
    if (taskOnly || !reviewing || lobbiesBefore.current !== undefined) return;
    const stop = new AbortController();
    lobbyApi.list(stop.signal).then(
      (list) => {
        // Not once one was asked for meanwhile (null): it may be among them already.
        if (lobbiesBefore.current === undefined && !stop.signal.aborted)
          lobbiesBefore.current = new Set(list.map(({ id }) => id));
      },
      () => {},
    );
    return () => stop.abort();
  }, [taskOnly, reviewing]);

  // Which steps are filled in well enough, as checkStep counts it.
  const stepReady = (id: StepId) =>
    id !== 'review' && checkStep(id) === undefined;
  // The steps opened so far. A check in the step bar only for one already gone through (not for
  // the ones the example fills before they are seen): it appears as the step is left.
  const [visited, setVisited] = useState<ReadonlySet<StepId>>(
    () =>
      new Set([
        stepId,
        ...wizardCatalog
          .map(({ id }) => id)
          .filter((id) => draft?.visited.includes(id)),
      ]),
  );
  if (!visited.has(step.id)) setVisited(new Set(visited).add(step.id));

  // Kept in the tab as it is written (a moment after each change, and on leaving), so that a link,
  // the browser's back or a page loaded again does not lose it.
  const [taskNow] = useState(
    () => editTask && textMark(JSON.stringify(editTask)),
  );
  const base = draft?.base ?? taskNow;
  const form: WizardDraft = {
    form: 1,
    step: step.id,
    visited: [...visited],
    name,
    seats: maxParticipants,
    minutes: durationMinutes,
    title,
    overview,
    sections: descriptionSections,
    method,
    files,
    references,
    start,
    source,
    selected,
    pickedTitles,
    taskId,
    base,
  };
  const latestForm = useRef(form);
  /** The task saved on the way to the lobby (not state yet: the review stays as it is meanwhile). */
  const savedTask = useRef<number>(undefined);
  const untouched = useRef<string>(undefined);
  const finished = useRef(false);
  const left = useRef(false);
  const [changed, setChanged] = useState(draft !== undefined);
  /** About what was brought back or put away, until the author goes on. */
  const [note, setNote] = useState(
    draft ? 'restored' : onBringBack ? 'dropped' : undefined,
  );
  useLayoutEffect(() => {
    latestForm.current = { ...form, taskId: form.taskId ?? savedTask.current };
  });
  /** Another form takes this one's place: it is not kept again as it goes. */
  const putAway = useCallback(() => {
    finished.current = true;
    return latestForm.current;
  }, []);
  const keepForm = useCallback(() => {
    if (!draftKey || finished.current) return false;
    untouched.current ??= wizardContent(latestForm.current);
    // Nothing of the author's in it: nothing to come back to.
    if (!draft && wizardContent(latestForm.current) === untouched.current) {
      forgetWizardDraft(draftKey);
      return false;
    }
    writeWizardDraft(draftKey, latestForm.current);
    return true;
  }, [draft, draftKey]);
  useEffect(() => {
    untouched.current ??= wizardContent(latestForm.current);
    const leaving = () => void keepForm();
    left.current = false;
    window.addEventListener('pagehide', leaving);
    return () => {
      left.current = true;
      window.removeEventListener('pagehide', leaving);
      leaving();
    };
  }, [keepForm]);
  useEffect(() => {
    if (!draftKey) return;
    const timer = window.setTimeout(() => {
      const kept = keepForm();
      setChanged(kept);
      if (kept) setNote((now) => (now === 'dropped' ? undefined : now));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    draftKey,
    keepForm,
    step.id,
    name,
    maxParticipants,
    durationMinutes,
    title,
    overview,
    descriptionSections,
    method,
    files,
    references,
    start,
    source,
    selected,
    taskId,
  ]);
  // Closing the tab ends what is kept in it, so the browser asks first.
  useEffect(() => {
    if (!changed) return;
    const ask = (event: BeforeUnloadEvent) => {
      if (!finished.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [changed]);
  const stepDone = (id: StepId) =>
    id !== step.id && visited.has(id) && stepReady(id);

  // Coming in from the right going on, from the left going back (the step's entrance).
  const [shown, setShown] = useState({ id: step.id, index: stepIndex });
  // None at first: the page itself comes in as in the profile (usePanelSwitch), not the step.
  const [direction, setDirection] = useState<1 | -1 | undefined>(undefined);
  if (shown.id !== step.id || shown.index !== stepIndex) {
    setShown({ id: step.id, index: stepIndex });
    // The same step with fewer before it (the task is saved) has not moved.
    if (shown.id !== step.id) setDirection(stepIndex > shown.index ? 1 : -1);
  }
  const wizardTop = useRef<HTMLElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  useFirstField(nameField);
  // Started over (or brought back) from the line under the heading, which is gone now: the focus
  // goes to the heading, not nowhere. Started over from the bottom of the last step („Otwórz
  // nowszą”), the page comes back up too, to where it says what was put away.
  useLayoutEffect(() => {
    if (!restarted) return;
    stopGlide();
    backToStepBar(wizardTop.current);
    stepHeading.current?.focus({ preventScroll: true });
  }, [restarted]);
  const stage = useRef<HTMLDivElement>(null);
  const stageHeight = useRef<number>(undefined);
  const openedStep = useRef(stepId);
  /** Where the page was scrolled as the step was left, and where its footer stood. */
  const leftAt = useRef<{ scroll: number; footer?: number }>(undefined);
  function noteLeaving() {
    leftAt.current = {
      scroll: window.scrollY,
      footer: document.querySelector<HTMLElement>('.site-footer')?.offsetTop,
    };
  }

  useLayoutEffect(() => {
    const box = stage.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let width: number | undefined;
    const observer = new ResizeObserver(() => {
      const { width: wide, height: after } = box.getBoundingClientRect();
      const before = stageHeight.current;
      // Another width: the window's size is changed, by hand; the panel just keeps up with it.
      const resized = width !== undefined && width !== wide;
      width = wide;
      stageHeight.current = after;
      if (resized) return;
      // In the task step (a new task or a saved one, the list coming in) the panel grows and
      // shrinks smoothly too, the buttons under it with it; anywhere else it only follows.
      if (
        before === undefined ||
        Math.abs(after - before) < 1 ||
        box.querySelector('.wizard-step')?.getAttribute('data-step') !==
          'task' ||
        !canAnimate(box)
      )
        return;
      // From where its bottom is drawn now, also in the middle of the last move.
      const from = before + resizeLeft(box) - after;
      playResize(box, from, {
        duration: Math.round(Math.min(440, 260 + Math.abs(from) * 0.4)),
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      });
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // The files step kept ready (as React's Activity does for a screen likely next): its editor is
  // made once, out of sight, in a free moment, and kept while the other steps are shown. Opening
  // the step only puts it in its place, leaving it only puts it away: nothing is made or taken
  // down on the way, and it looks and moves as before. It lives in an element of its own (a
  // portal), so it stays the same while the steps around it change.
  const projectEditor = useRef<TaskProjectEditorHandle>(null);
  const [projectHolder] = useState(() => {
    if (typeof document === 'undefined') return null;
    const holder = document.createElement('div');
    holder.style.display = 'contents';
    return holder;
  });
  const projectSlot = useRef<HTMLDivElement>(null);
  const projectPark = useRef<HTMLDivElement>(null);
  const [projectKept, setProjectKept] = useState(false);
  if (creatingTask && step.id === 'project' && !projectKept)
    setProjectKept(true);
  // The editor's code is not the form's: it is fetched and run behind the first steps, in the
  // page's free moments, and the files step is made right after it, each as a piece of its own.
  useEffect(() => {
    if (
      !creatingTask ||
      projectKept ||
      typeof window.matchMedia !== 'function' ||
      /jsdom/i.test(navigator.userAgent)
    )
      return;
    // The code is here already (got ready before the wizard was opened): the step is made as it
    // always was, a moment after the wizard's own entrance.
    if (javaEditorModule)
      return whenSettled(() => setProjectKept(true), 1500, 3000);
    let stopped = false;
    let cancelKeep: (() => void) | undefined;
    const here = () => {
      if (!stopped)
        cancelKeep ??= whenSettled(() => setProjectKept(true), 400, 3000);
    };
    // Without it the step shows its files with an empty code field, and asks again.
    const missing = () => undefined;
    // In a free moment; but someone who writes on without a pause must not come to the files
    // before their editor: after some seconds it is run whatever they do.
    const cancelLoad = whenSettled(
      () => void loadJavaEditorAhead().then(here, missing),
      300,
      1500,
    );
    const atLast = window.setTimeout(
      () => void loadJavaEditor().then(here, missing),
      8000,
    );
    return () => {
      stopped = true;
      cancelLoad();
      cancelKeep?.();
      window.clearTimeout(atLast);
    };
  }, [creatingTask, projectKept]);
  useLayoutEffect(() => {
    if (!projectHolder) return;
    const place =
      step.id === 'project' ? projectSlot.current : projectPark.current;
    if (place && projectHolder.parentElement !== place)
      place.append(projectHolder);
  });

  const stepList = useRef<HTMLOListElement>(null);
  const shownNumbers = useRef<Map<string, string>>(undefined);
  useLayoutEffect(() => {
    const list = stepList.current;
    if (!list) return;
    const now = new Map(
      [...list.querySelectorAll<HTMLElement>('li')].map((item) => [
        item.dataset.stepId ?? '',
        item.querySelector('.wizard-step-number')?.textContent ?? '',
      ]),
    );
    const before = shownNumbers.current;
    shownNumbers.current = now;
    if (
      !before ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return;
    for (const item of list.querySelectorAll<HTMLElement>('li')) {
      const id = item.dataset.stepId ?? '';
      if (
        before.get(id) === now.get(id) ||
        item.dataset.collapsed !== undefined
      )
        continue;
      const grew = Number(now.get(id)) > Number(before.get(id));
      item.querySelector('.wizard-step-number')?.animate?.(
        [
          { opacity: 0, translate: `0 ${grew ? '0.5em' : '-0.5em'}` },
          { opacity: 1, translate: '0 0' },
        ],
        {
          duration: 320,
          delay: 120,
          easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
          fill: 'backwards',
        },
      );
    }
  }, [wizardSteps.length]);

  // A new step: the stage glides to its height, the page comes back up to the step bar if it
  // was scrolled past it, and the focus goes to the step's question (for keyboards and readers).
  useLayoutEffect(() => {
    if (openedStep.current === stepId) return;
    openedStep.current = stepId;
    const box = stage.current;
    const top = wizardTop.current;
    const left = leftAt.current;
    leftAt.current = undefined;
    const at = left?.scroll ?? window.scrollY;
    // How much the browser has cut the scroll by, the new step being shorter.
    const cut = Math.max(0, at - window.scrollY);
    if (!backToStepBar(top, cut) && cut) {
      // The step bar in sight stays under the pointer, as the section's switch does.
      keepPlace(0, at);
      window.scrollTo({ top: at, behavior: 'instant' });
    }
    stepHeading.current?.focus({ preventScroll: true });
    if (!box) return;
    const before = stageHeight.current;
    const after = box.getBoundingClientRect().height;
    stageHeight.current = after;
    if (before === undefined || !canAnimate(box)) return;
    // The step is laid out once, at its own height; the buttons under it, the panel's edge and the
    // page's end go there from where they were (moved by the graphics card, so a step that brings
    // a code editor with it does not hold them).
    const from = before + resizeLeft(box) - after;
    if (Math.abs(from) < 1) return;
    playResize(
      box,
      from,
      {
        duration: Math.round(Math.min(480, 280 + Math.abs(from) * 0.4)),
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      left?.footer,
    );
  }, [stepId]);

  // The step shown goes out first (as the view in „Treść” does): the click is answered in the very
  // next frame, and the new step is made once nothing is left to hold up.
  const leavingStep = useRef<{ to: StepId; motion: Animation; timer: number }>(
    undefined,
  );
  useEffect(() => () => window.clearTimeout(leavingStep.current?.timer), []);
  function goToStep(id: StepId) {
    // Being created: what goes wrong is said on the review.
    if (action.pending) return;
    const leaving = leavingStep.current;
    if (leaving?.to === id) return;
    leavingStep.current = undefined;
    window.clearTimeout(leaving?.timer);
    leaving?.motion.cancel();
    const open = () => {
      leavingStep.current = undefined;
      action.clear();
      setFormError(undefined);
      setReplaced(undefined);
      setNote(undefined);
      if (id !== stepId) noteLeaving();
      setStepId(id);
    };
    const shown = stage.current?.querySelector('.wizard-step');
    if (id === step.id || !shown || !canAnimate(shown)) {
      open();
      return;
    }
    const side =
      wizardSteps.findIndex((item) => item.id === id) > stepIndex ? -1 : 1;
    leavingStep.current = {
      to: id,
      motion: shown.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: `translateX(${side * 0.75}rem)` },
        ],
        {
          duration: stepLeave,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          fill: 'forwards',
        },
      ),
      timer: window.setTimeout(open, stepLeave),
    };
  }

  /** "Dalej" (or Enter in a field): the step is checked, then the next one opens. */
  function submitStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step.id === 'review') {
      void create(event);
      return;
    }
    const message = checkStep(step.id);
    if (message) {
      setFormError({ section: errorPlaces[step.id], message });
      return;
    }
    if (nextStep) goToStep(nextStep.id);
  }

  const texts =
    taskOnly && step.id === 'task'
      ? taskOnlyStart
      : editing && step.id === 'review'
        ? editReview
        : editing && step.id === 'project'
          ? editProject
          : stepTexts[step.id];
  // A step's problem, as long as it is one: it goes as soon as the step is filled in.
  const stepError =
    step.id !== 'review' && formError?.section === errorPlaces[step.id]
      ? checkStep(step.id)
      : undefined;
  // Filled in, it is over: the next example begun is not a mistake until „Dalej” is pressed.
  if (
    step.id !== 'review' &&
    formError?.section === errorPlaces[step.id] &&
    !stepError
  )
    setFormError(undefined);
  // The first step says what it lacks beside the field itself, not above the step.
  const sessionError = step.id === 'session' ? stepError : undefined;
  // So does the task's text: an empty title or description under its field, an example begun
  // and not finished under its values.
  const exampleGap = findExampleGap(descriptionSections, initial?.sections);
  const descriptionErrors =
    step.id === 'description' && stepError
      ? {
          title: title.trim() ? undefined : 'Wpisz tytuł zadania.',
          overview: overview.trim()
            ? undefined
            : 'Opisz, co uczestnik ma zrobić.',
          example: exampleGap?.message === stepError ? exampleGap : undefined,
        }
      : undefined;
  // And the list of saved tasks: nothing chosen in it.
  const taskError = step.id === 'task' ? stepError : undefined;
  // And the tests and references: in the list's row (or under it) and under the references.
  const checksError = step.id === 'checks' ? stepError : undefined;
  const fieldError =
    !!sessionError ||
    !!taskError ||
    !!descriptionErrors?.title ||
    !!descriptionErrors?.overview ||
    !!descriptionErrors?.example ||
    !!checksError;
  const sessionField = sessionError ? sessionProblem() : undefined;
  const sessionFields = (
    <div className="wizard-fields">
      <FormField
        ref={nameField}
        className="wizard-field wizard-field--name"
        label="Nazwa lobby"
        placeholder="np. Laboratorium algorytmów"
        autoComplete="off"
        required
        maxLength={120}
        value={name}
        error={sessionField === 'name' ? sessionError : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      {/* Side by side (one under the other on a phone): the whole step fits on a laptop screen. */}
      <div className="wizard-pair">
        <ChoiceTrack
          name="seats"
          legend="Liczba miejsc"
          note="razem z Tobą"
          presets={seatPresets}
          value={maxParticipants}
          onChange={setMaxParticipants}
          min={seatLimits.min}
          max={seatLimits.max}
          step={1}
          optionName={(count) => `${count} ${seatsUnit(count)}`}
          customLabel="Inna"
          customName="Inna liczba miejsc"
          fieldName="Liczba miejsc"
          unit={seatsUnit}
          less="Mniej miejsc"
          more="Więcej miejsc"
          error={sessionField === 'seats' ? sessionError : undefined}
        />
        <ChoiceTrack
          name="minutes"
          legend="Czas sesji"
          note="w minutach"
          presets={minutePresets}
          value={durationMinutes}
          onChange={setDurationMinutes}
          min={minuteLimits.min}
          max={minuteLimits.max}
          step={5}
          optionName={(minutes) => `${minutes} minut`}
          customLabel="Inny"
          customName="Inny czas sesji"
          fieldName="Czas sesji (minuty)"
          unit={() => 'min'}
          less="Krócej o 5 minut"
          more="Dłużej o 5 minut"
          error={sessionField === 'minutes' ? sessionError : undefined}
        />
      </div>
    </div>
  );
  const choices = [
    {
      value: 'new' as const,
      label: 'Nowe zadanie',
      icon: 'pencil',
      text: 'Napiszesz treść, dodasz pliki i testy. Zadanie zapisze się w Twoich zadaniach.',
    },
    {
      value: 'saved' as const,
      label: 'Wybierz z moich zadań',
      icon: 'tasks',
      text:
        savedCount === undefined ? (
          'Użyjesz zadania przygotowanego wcześniej, bez pisania go od nowa.'
        ) : savedCount === 0 ? (
          'Nie masz jeszcze zapisanych zadań. Nowe zapisze się tutaj samo.'
        ) : (
          <>
            <strong>
              Masz {savedCount}{' '}
              {plural(
                savedCount,
                'zapisane zadanie',
                'zapisane zadania',
                'zapisanych zadań',
              )}
              .
            </strong>{' '}
            Do jednej sesji wybierzesz kilka.
          </>
        ),
    },
  ];
  const taskFields = (
    <div className="wizard-fields">
      {!taskOnly && (
        <fieldset className="wizard-choices create-task-source">
          <legend className="sr-only">Zadania w sesji</legend>
          {choices.map(({ value, label, icon, text }) => (
            <div
              key={value}
              className="wizard-choice"
              data-checked={choice === value || undefined}
            >
              <span className="wizard-choice-icon" aria-hidden="true">
                <Icon name={icon} />
              </span>
              {/* The tile picked: a check drawn in its corner, as „Zapisano” in the profile. */}
              <span className="wizard-choice-check" aria-hidden="true">
                <Icon name="check" />
              </span>
              <label>
                <input
                  type="radio"
                  name="task-source"
                  checked={choice === value}
                  aria-describedby={`task-source-${value}`}
                  onChange={() => chooseSource(value)}
                />
                {label}
              </label>
              <p id={`task-source-${value}`}>{text}</p>
            </div>
          ))}
        </fieldset>
      )}
      {/* What the tile picked opens under it: a new one comes in with a soft rise. */}
      <div key={source} className="wizard-reveal">
        {source === 'saved' ? (
          <WizardTaskPicker
            first={owned}
            error={taskError}
            page={taskPage}
            onPage={setTaskPage}
            selected={selected}
            titles={pickedTitles}
            onToggle={({ id, title: picked }) => {
              setSelected((now) =>
                now.includes(id)
                  ? now.filter((other) => other !== id)
                  : [...now, id].slice(0, maxSessionTasks),
              );
              setPickedTitles((now) => ({ ...now, [id]: picked }));
            }}
            onNew={() => chooseSource('new')}
          />
        ) : creatingTask ? (
          <SegmentedChoice
            name="task-start"
            legend="Od czego zaczniesz?"
            // A task alone: the step's question already asks it.
            legendHidden={taskOnly}
            options={taskStarts}
            value={start}
            onChange={chooseStart}
            disabled={action.pending || importing}
          >
            <p className="wizard-start-note" aria-live="polite">
              {replaced ? (
                <>
                  <span key="replaced" className="wizard-start-text">
                    Twoje zmiany w zadaniu zastąpiło{' '}
                    {start === 'blank'
                      ? 'puste zadanie'
                      : 'przykładowe zadanie'}
                    .
                  </span>{' '}
                  <button
                    type="button"
                    className="wizard-undo"
                    onClick={undoStart}
                  >
                    Cofnij
                  </button>
                </>
              ) : start === 'example' ? (
                <span key="example" className="wizard-start-text">
                  Pliki, testy i treść zadania{' '}
                  <strong>„{javaExample.title}”</strong>. Przerobisz je na swoje
                  w kolejnych krokach.
                </span>
              ) : (
                <span key="blank" className="wizard-start-text">
                  Pliki, testy i treść dodasz w kolejnych krokach.
                </span>
              )}
            </p>
          </SegmentedChoice>
        ) : (
          <p role="status" className="lobby-hint">
            {action.pending
              ? 'Zadanie zapisane. Tworzenie lobby…'
              : 'Zadanie zapisane. Możesz ponowić samo utworzenie lobby.'}
          </p>
        )}
      </div>
    </div>
  );
  // The last step: what will be made, part by part, each with its way back (a check
  // answers page). A part that still lacks something says what, in its row, and the
  // creating waits for it; under the list, what happens once the lobby is made.
  const seats = seatCount(maxParticipants);
  const roleCount = (role: FileRole) =>
    files.filter(({ type }) => type === role).length;
  const examples = (descriptionSections.examples ?? []).filter(
    isExampleFilled,
  ).length;
  const constraints = (descriptionSections.constraints ?? []).filter(
    ({ text }) => text.trim(),
  ).length;
  const cases =
    (inference.publicSuite?.testIds.length ?? 0) +
    (inference.hiddenSuite?.testIds.length ?? 0);
  // The example gone through as it was: easily by clicking „Dalej” alone. It may stay, but said.
  const exampleUnchanged = creatingTask && exampleAsGiven;
  const chosenId = selected.at(0);
  const chosenTitles = selected.map(
    (chosen) =>
      savedTasks?.find(({ id }) => id === chosen)?.title ||
      pickedTitles[chosen] ||
      `Zadanie nr ${chosen}`,
  );
  const reviewRows: {
    id: Exclude<StepId, 'review'>;
    icon: string;
    label: string;
    value: ReactNode;
    detail: ReactNode;
    change: string;
    /** Where its „Zmień” goes, when not to its own step. */
    to?: StepId;
    /** Nothing wrong, but worth a look: said in amber in place of the detail. */
    note?: string;
  }[] = [
    {
      id: 'session',
      icon: 'users',
      label: 'Sesja',
      value: name.trim() || 'Bez nazwy',
      detail: `${seats} ${seatsUnit(seats)} z prowadzącym · ${Number(durationMinutes) || 0} min`,
      change: 'Zmień ustawienia sesji',
    },
    {
      id: 'task',
      icon: 'tasks',
      label: source === 'saved' && selected.length > 1 ? 'Zadania' : 'Zadanie',
      value:
        source === 'saved'
          ? chosenId === undefined
            ? 'Nie wybrano zadania'
            : selected.length > 1
              ? `${selected.length} ${plural(selected.length, 'zadanie', 'zadania', 'zadań')} w tej kolejności`
              : chosenTitles[0]
          : title.trim() || 'Bez tytułu',
      detail: editing
        ? 'Zapisane w Twoich zadaniach'
        : source === 'saved'
          ? selected.length > 1
            ? chosenTitles
                .map((one, index) => `${index + 1}. ${one}`)
                .join(' · ')
            : `Z Twoich zadań · #${chosenId}`
          : creatingTask
            ? 'Nowe, zapisze się w Twoich zadaniach'
            : 'Już zapisane',
      note: exampleUnchanged
        ? savedTasks?.some((task) => task.title === javaExample.title)
          ? 'To przykład bez zmian. Masz już zadanie o tym tytule, powstanie kolejne.'
          : 'To przykład bez zmian. Zapisze się w Twoich zadaniach.'
        : undefined,
      change: 'Zmień zadanie',
      // A task alone: its title is written in „Treść”.
      to: taskOnly ? 'description' : undefined,
    },
    ...(creatingTask
      ? [
          {
            id: 'project' as const,
            icon: 'folder',
            label: 'Pliki projektu',
            value: `${files.length} ${plural(files.length, 'plik', 'pliki', 'plików')}`,
            detail: (
              <span className="wizard-review-roles">
                {(Object.keys(fileRoleTags) as FileRole[])
                  .filter((role) => roleCount(role))
                  .map((role) => (
                    <span
                      key={role}
                      className="wizard-review-role"
                      data-role={role}
                    >
                      <Icon name={fileRoleTags[role].icon} />
                      {roleCount(role)} {fileRoleTags[role].label}
                    </span>
                  ))}
              </span>
            ),
            change: 'Zmień pliki projektu',
          },
          {
            id: 'checks' as const,
            icon: 'chart',
            label: 'Testy i ranking',
            value:
              [hasPublic && 'publiczne', hasHidden && 'ukryte']
                .filter(Boolean)
                .join(' i ')
                .replace(/^./, (first) => 'Testy ' + first) || 'Brak testów',
            detail: [
              cases &&
                `${cases} ${plural(cases, 'przypadek', 'przypadki', 'przypadków')}`,
              inference.method &&
                (wholeClass
                  ? 'cała klasa ' + wholeClass
                  : 'metoda ' + inference.method.methodName),
              patterns
                ? `${patterns} ${plural(patterns, 'wzorzec', 'wzorce', 'wzorców')} w rankingu`
                : 'bez wzorców w rankingu',
            ]
              .filter(Boolean)
              .join(' · '),
            change: 'Zmień testy i ranking',
          },
          {
            id: 'description' as const,
            icon: 'file',
            label: 'Treść zadania',
            value: [
              'Opis',
              examples
                ? `${examples} ${plural(examples, 'przykład', 'przykłady', 'przykładów')}`
                : 'bez przykładów',
              constraints &&
                `${constraints} ${plural(constraints, 'ograniczenie', 'ograniczenia', 'ograniczeń')}`,
            ]
              .filter(Boolean)
              .join(' · '),
            detail: (
              <span className="wizard-review-excerpt">
                {overview.trim()
                  ? // Code in it as the participant sees it, without the marks.
                    overview
                      .trim()
                      .replace(/\*\*(?!\s)([^*\r\n]+)(?<!\s)\*\*/g, '$1')
                      .split(/`([^`\r\n]+)`/g)
                      .map((part, index) =>
                        index % 2 ? <code key={index}>{part}</code> : part,
                      )
                  : 'Bez opisu'}
              </span>
            ),
            change: 'Zmień treść zadania',
          },
        ]
      : []),
  ];
  if (taskOnly) reviewRows.splice(0, 1);
  const made = editing
    ? 'Zmiany zapiszesz'
    : taskOnly
      ? 'Zadanie utworzysz'
      : 'Lobby utworzysz';
  const reviewProblems = reviewRows.filter(({ id }) => checkStep(id)).length;
  const review = (
    <div className="wizard-review-step">
      {reviewProblems > 0 && (
        <p className="wizard-review-alert" role="status">
          <Icon name="alert" />
          {reviewProblems === 1
            ? `Jedna część wymaga poprawy. ${made}, gdy będzie gotowa.`
            : `${reviewProblems} części wymagają poprawy. ${made}, gdy będą gotowe.`}
        </p>
      )}
      <ul className="wizard-review-list">
        {reviewRows.map((row) => {
          const problem = checkStep(row.id);
          return (
            <li
              key={row.id}
              data-state={problem ? 'error' : row.note ? 'note' : 'ok'}
            >
              <span className="wizard-check-icon" aria-hidden="true">
                <Icon name={problem ? 'alert' : row.icon} />
              </span>
              <div className="wizard-review-text">
                <span className="wizard-review-label">{row.label}</span>
                <span className="wizard-review-value">{row.value}</span>
                {problem ? (
                  <span className="wizard-review-detail is-error">
                    {problem}
                  </span>
                ) : (
                  <span
                    className={
                      row.note
                        ? 'wizard-review-detail is-note'
                        : 'wizard-review-detail'
                    }
                  >
                    {row.note ?? row.detail}
                  </span>
                )}
              </div>
              <button
                type="button"
                className={
                  problem ? 'wizard-review-edit is-fix' : 'wizard-review-edit'
                }
                onClick={() => goToStep(row.to ?? row.id)}
                aria-label={problem ? 'Popraw: ' + row.label : row.change}
              >
                {problem ? 'Popraw' : 'Zmień'}
              </button>
            </li>
          );
        })}
      </ul>
      <section className="wizard-review-next" aria-labelledby="wizard-next">
        <h3 id="wizard-next">{editing ? 'Po zapisaniu' : 'Po utworzeniu'}</h3>
        {editing ? (
          <ul>
            <li>
              <Icon name="lobby" />
              Nowe lobby dostaną zadanie w tej wersji.
            </li>
            <li>
              <Icon name="clock" />
              Trwające i zakończone sesje zachowują swoją wersję.
            </li>
          </ul>
        ) : taskOnly ? (
          <ul>
            <li>
              <Icon name="tasks" />
              Zadanie pojawi się w Twoich zadaniach.
            </li>
            <li>
              <Icon name="lobby" />
              Użyjesz go, tworząc lobby: „Wybierz z moich zadań”.
            </li>
            <li>
              <Icon name="pencil" />
              Zmienisz je później z listy Twoich zadań.
            </li>
          </ul>
        ) : (
          <ul>
            <li>
              <Icon name="users" />
              Dostaniesz kod zaproszenia. Uczestnicy dołączą nim przed startem,
              a spóźnieni także w trakcie sesji.
            </li>
            <li>
              <Icon name="play" />
              Sesję zaczniesz w lobby przyciskiem „Rozpocznij sesję”.
            </li>
            {creatingTask && (
              <li>
                <Icon name="tasks" />
                Zadanie zostanie w Twoich zadaniach, użyjesz go ponownie.
              </li>
            )}
            <li className="wizard-review-estimate">
              <SessionEstimateHint
                short
                className="create-capacity-hint wizard-review-hint"
                participants={seats - 1}
                tasks={source === 'saved' ? Math.max(1, selected.length) : 1}
                ranking={source === 'saved' || patterns > 0}
              />
            </li>
          </ul>
        )}
      </section>
    </div>
  );
  return (
    <section
      ref={pageRef}
      className="lobby-page lobby-create create-fresh create-wizard"
      aria-labelledby="lobby-title"
    >
      <form
        id={formId}
        className="create-wizard-form"
        noValidate
        onSubmit={submitStep}
      >
        <nav
          ref={wizardTop}
          className="wizard-steps"
          aria-label={
            editing
              ? 'Kroki edycji zadania'
              : taskOnly
                ? 'Kroki tworzenia zadania'
                : 'Kroki tworzenia lobby'
          }
        >
          <ol ref={stepList}>
            {wizardCatalog.map(
              ({ id, label: catalogLabel, name: catalogName }, place) => {
                // A task alone: its first step is only where to start from.
                const startOnly = taskOnly && id === 'task';
                const label = startOnly ? 'Start' : catalogLabel;
                const stepName = startOnly ? 'Start' : catalogName;
                const index = wizardSteps.findIndex((item) => item.id === id);
                const shown = index >= 0;
                const state =
                  index === stepIndex
                    ? 'current'
                    : shown && stepDone(id)
                      ? 'done'
                      : 'todo';
                const previous = index > 0 ? wizardSteps[index - 1] : undefined;
                return (
                  <li
                    key={id}
                    data-state={state}
                    data-step-id={id}
                    // The line to it green once the step before (in play) is done.
                    data-line={
                      previous && stepDone(previous.id) ? 'done' : undefined
                    }
                    // Out of play: folds away (the others close up), and is gone for readers.
                    data-collapsed={shown ? undefined : ''}
                    data-first={index === 0 ? '' : undefined}
                    aria-hidden={shown ? undefined : true}
                    inert={!shown}
                  >
                    <button
                      type="button"
                      aria-label={`Krok ${index + 1}: ${stepName}${state === 'done' ? ' (gotowy)' : ''}`}
                      aria-current={index === stepIndex ? 'step' : undefined}
                      onClick={() => goToStep(id)}
                    >
                      {/* The number and the check in one place: one fades, the other is drawn. */}
                      <span className="wizard-step-mark" aria-hidden="true">
                        <span className="wizard-step-number">
                          {shown ? index + 1 : place + 1}
                        </span>
                        <Icon name="check" />
                      </span>
                      <span className="wizard-step-label" aria-hidden="true">
                        {label}
                      </span>
                    </button>
                  </li>
                );
              },
            )}
          </ol>
        </nav>
        <div className="wizard-stage" ref={stage}>
          <div
            key={step.id}
            className="wizard-step"
            data-step={step.id}
            data-direction={direction}
          >
            <header className="wizard-head">
              <p className="wizard-eyebrow">
                Krok {stepIndex + 1} z {wizardSteps.length}
              </p>
              <h2 ref={stepHeading} tabIndex={-1}>
                {texts.question}
              </h2>
              <p>{texts.lead}</p>
              {note && (
                <p className="wizard-restored" role="status">
                  {note === 'restored'
                    ? editing
                      ? base === taskNow
                        ? 'To Twoje niezapisane zmiany.'
                        : 'To Twoje niezapisane zmiany, ale zapisane zadanie zmieniło się od tamtej pory.'
                      : taskOnly
                        ? 'To Twoje niedokończone zadanie.'
                        : 'To Twoje niedokończone lobby.'
                    : editing
                      ? 'Odrzucono niezapisane zmiany.'
                      : 'Zaczynasz od nowa.'}{' '}
                  <button
                    type="button"
                    className="wizard-undo"
                    onClick={() => {
                      const now = putAway();
                      if (note === 'restored') onStartOver(now);
                      else onBringBack?.();
                    }}
                  >
                    {note === 'dropped'
                      ? 'Cofnij'
                      : editing
                        ? 'Odrzuć je'
                        : 'Zacznij od nowa'}
                  </button>
                </p>
              )}
            </header>
            {stepError && !fieldError && (
              <div
                className="wizard-error"
                id="create-validation-error"
                tabIndex={-1}
              >
                <Alert title={stepError} variant="error" announce />
              </div>
            )}
            <fieldset
              className="wizard-body"
              disabled={action.pending || (step.id !== 'task' && importing)}
            >
              <legend className="sr-only">{texts.question}</legend>
              {step.id === 'session' && sessionFields}
              {step.id === 'task' && taskFields}
              {step.id === 'description' && (
                <TaskDescriptionFields
                  title={title}
                  description={description}
                  overview={overview}
                  codeHint={
                    'missing' in codeParameters &&
                    codeParameters.missing === 'choice'
                      ? 'wróć do kroku „Testy i ranking” i wybierz metodę'
                      : 'dodaj kod w kroku „Pliki projektu”: sygnatura weźmie się z niego'
                  }
                  wholeClass={wholeClass}
                  errors={descriptionErrors}
                  onPreview={() => setFormError(undefined)}
                  onEditFiles={() => goToStep('project')}
                  editRequired={!!stepError}
                  files={files}
                  minutes={
                    taskOnly ? undefined : Number(durationMinutes) || undefined
                  }
                  onTitle={setTitle}
                  sections={descriptionSections}
                  onOverview={setOverview}
                  onSections={(patch) =>
                    setDescriptionSections((current) => ({
                      ...current,
                      ...patch,
                    }))
                  }
                />
              )}
              {step.id === 'project' && (
                // The kept files step is put here (see projectHolder).
                <div ref={projectSlot} className="wizard-project-slot" />
              )}
              {step.id === 'checks' && (
                <div className="wizard-checks-step">
                  <JavaTestSettings
                    inference={inference}
                    files={files}
                    selectMethod={setMethod}
                    layout="flow"
                    onEditFiles={() => goToStep('project')}
                    onAddTests={(role) => {
                      // Come here past the files step: it is made now, to take the file.
                      if (!projectKept) flushSync(() => setProjectKept(true));
                      projectEditor.current?.addTests(role);
                      goToStep('project');
                    }}
                    onAddShared={(name) => {
                      if (!projectKept) flushSync(() => setProjectKept(true));
                      projectEditor.current?.addShared(name);
                      goToStep('project');
                    }}
                    errorId={
                      checksError && !inference.suites ? taskErrorId : undefined
                    }
                  />
                  <TaskReferences
                    files={files}
                    drafts={references}
                    onDrafts={setReferences}
                    disabled={action.pending || importing}
                    layout="flow"
                    onEditFiles={() => goToStep('project')}
                    error={inference.suites ? checksError : undefined}
                    errorId={taskErrorId}
                  />
                </div>
              )}
              {step.id === 'review' && review}
            </fieldset>
            {step.id === 'review' && conflict && (
              <div ref={errorOutput} className="wizard-unsaved" tabIndex={-1}>
                <Alert
                  title="To zadanie zmieniono tymczasem w innym oknie albo na innym urządzeniu. Nic jeszcze nie zapisano."
                  variant="error"
                  announce
                >
                  <div className="wizard-conflict">
                    <Button
                      type="submit"
                      variant="secondary"
                      onClick={() => {
                        overwrites.current = conflict.mark;
                      }}
                    >
                      Zapisz moją wersję
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => onNewer(putAway(), conflict.task)}
                    >
                      Otwórz nowszą
                    </Button>
                  </div>
                </Alert>
              </div>
            )}
            {step.id === 'review' && action.error && (
              <div ref={errorOutput} className="wizard-unsaved" tabIndex={-1}>
                <Alert title={action.error} variant="error" announce />
              </div>
            )}
          </div>
        </div>
        {/* Where the files step waits, out of sight, while another step is shown. */}
        <div ref={projectPark} hidden />
        {projectHolder &&
          projectKept &&
          // Also while a saved task is looked for: coming back to the new one finds it as it was.
          taskId === undefined &&
          createPortal(
            <TaskProjectEditor
              key={draftRevision}
              files={files}
              onFiles={setFiles}
              disabled={action.pending}
              importing={importing}
              setImporting={setImporting}
              layout="flow"
              method={method}
              ref={projectEditor}
              freeKey={
                Math.max(
                  -1,
                  ...files.map(({ key }) => key),
                  ...references.flatMap(({ files: own }) =>
                    Object.keys(own).map(Number),
                  ),
                ) + 1
              }
            />,
            projectHolder,
          )}
        <div
          className="wizard-footer"
          // A step of a few fields, not a list or files: on a phone nothing needs to be held in sight (create-wizard.css).
          data-short={
            step.id === 'session' ||
            (step.id === 'task' && creatingTask) ||
            undefined
          }
        >
          {stepIndex > 0 ? (
            <Button
              variant="secondary"
              className="wizard-back"
              disabled={action.pending}
              onClick={() => goToStep(wizardSteps[stepIndex - 1].id)}
            >
              <Icon name="arrowLeft" /> Wstecz
            </Button>
          ) : step.id === 'session' ? (
            // Under the choices it follows from, in the place of „Wstecz”.
            <SessionEstimateHint
              short
              className="create-capacity-hint wizard-estimate"
              participants={seatCount(maxParticipants) - 1}
              tasks={source === 'saved' ? Math.max(1, selected.length) : 1}
            />
          ) : (
            <span />
          )}
          <Button
            type="submit"
            className="wizard-next"
            disabled={importing}
            // The second click of a double one on „Dalej: Przegląd”: the summary is not seen yet.
            onClick={(event) => {
              if (step.id === 'review' && event.detail > 1)
                event.preventDefault();
            }}
            loading={step.id === 'review' && action.pending}
            loadingLabel={
              editing
                ? 'Zapisywanie zmian…'
                : taskOnly
                  ? 'Zapisywanie zadania…'
                  : 'Tworzenie lobby…'
            }
          >
            {step.id === 'review' ? (
              editing ? (
                'Zapisz zmiany'
              ) : taskOnly ? (
                'Utwórz zadanie'
              ) : (
                'Utwórz lobby'
              )
            ) : (
              <span>
                Dalej
                {nextStep && (
                  <span className="wizard-next-to">: {nextStep.name}</span>
                )}
              </span>
            )}{' '}
            <Icon name="arrowRight" />
          </Button>
        </div>
      </form>
    </section>
  );
}
