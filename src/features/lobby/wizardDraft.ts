import {
  formatTaskDescription,
  type TaskDescriptionSections,
} from '../workspace/formatTaskDescription';
import type { ReferenceDraft } from './referenceDrafts';
import type { TaskSource, TaskStart } from './sessionDefaults';
import type { ProjectFile } from './TaskProjectEditor';

/**
 * A lobby or a task still being made: kept in the tab, so that leaving the wizard (a link, the
 * browser's back), loading the page again or signing in anew does not lose it. Gone when it is
 * made, when the author starts over, or with the tab.
 */
export type WizardDraft = {
  form: 1;
  step: string;
  visited: string[];
  name: string;
  seats: string;
  minutes: string;
  title: string;
  overview: string;
  sections: TaskDescriptionSections;
  method?: string;
  files: ProjectFile[];
  references: ReferenceDraft[];
  start: TaskStart;
  source: TaskSource;
  selected: number[];
  pickedTitles?: Record<number, string>;
  /** The task is saved already, only the lobby is still to be made. */
  taskId?: number;
  /** A saved task changed: a mark of it as it was then, to tell when it has changed since. */
  base?: string;
};

/** One draft for each person and each thing made: a lobby, a new task, a saved task changed. */
export function wizardDraftKey(userId: number, what: string) {
  return `codelobby.wizard.${JSON.stringify([userId, what])}`;
}

/** Which lobby begun from a saved task was written in last. */
const lastLobby = 'codelobby.wizard.last-lobby';

/**
 * A lobby made from a saved task („Użyj w lobby”) has a draft of its own; „Utwórz lobby” by itself
 * goes on with the one left last, when nothing else is unfinished there.
 */
export function lobbyDraftKey(userId: number, chosenTask?: number) {
  if (chosenTask) return wizardDraftKey(userId, `lobby with ${chosenTask}`);
  const own = wizardDraftKey(userId, 'lobby');
  if (readWizardDraft(own)) return own;
  try {
    const last = window.sessionStorage.getItem(lastLobby);
    const [user] = JSON.parse(
      last?.slice(last.indexOf('[')) ?? '[]',
    ) as unknown[];
    if (last && user === userId && readWizardDraft(last)) return last;
  } catch {
    // Nothing to go on with.
  }
  return own;
}

const text = (value: unknown) => typeof value === 'string';

/** Drafts the browser had no room for: safe while the site is open, not when it is loaded again. */
const roomless = new Map<string, WizardDraft>();

/** What the author put in, as one text: whether anything differs from the start. */
export function wizardContent(draft: WizardDraft) {
  return JSON.stringify([
    draft.name,
    draft.seats,
    draft.minutes,
    draft.title,
    draft.overview,
    // As it would be saved: an empty example, or one taken out and brought back, changes nothing.
    formatTaskDescription('', draft.sections),
    draft.method,
    draft.files,
    draft.references,
    draft.selected,
    draft.taskId,
  ]);
}

export function readWizardDraft(
  key: string | undefined,
): WizardDraft | undefined {
  if (!key) return undefined;
  if (roomless.has(key)) return roomless.get(key);
  try {
    const draft = JSON.parse(
      window.sessionStorage.getItem(key) ?? 'null',
    ) as Partial<WizardDraft> | null;
    if (
      draft?.form !== 1 ||
      ![
        draft.step,
        draft.name,
        draft.seats,
        draft.minutes,
        draft.title,
        draft.overview,
      ].every(text) ||
      !draft.sections ||
      ![draft.visited, draft.files, draft.references, draft.selected].every(
        Array.isArray,
      )
    )
      return undefined;
    return draft as WizardDraft;
  } catch {
    return undefined;
  }
}

export function writeWizardDraft(key: string, draft: WizardDraft) {
  roomless.delete(key);
  try {
    window.sessionStorage.setItem(key, JSON.stringify(draft));
    if (key.includes('"lobby with '))
      window.sessionStorage.setItem(lastLobby, key);
  } catch {
    forgetWizardDraft(key);
    roomless.set(key, draft);
  }
}

export function forgetWizardDraft(key: string | undefined) {
  if (!key) return;
  roomless.delete(key);
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Nothing was kept, then.
  }
}
