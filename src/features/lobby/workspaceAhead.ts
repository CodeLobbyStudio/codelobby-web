import { breath } from '../workspace/breath';
import { editorCodeAhead } from '../workspace/editorCodeAhead';
import {
  loadEditorForPage,
  loadJavaEditor,
} from '../workspace/javaEditorAhead';
import { lobbyApi, type Workspace } from './lobbyApi';
import type * as LobbyWorkspaceModule from './LobbyWorkspacePage';
import { aheadOf } from './reviewAhead';

/**
 * What the way from a lobby's room into a task's editor needs, got ready before the click: the code
 * editor's own code (the biggest there is), the page's, and the task with the person's text. So the
 * link opens into the editor with everything in it, not into a loading screen behind a picture of
 * the room held still.
 */

/** A task's editor in a lobby once its module has come; a live binding for App. */
export let lobbyWorkspaceModule: typeof LobbyWorkspaceModule | undefined;

/**
 * The editor's code first, in its pieces, and only then the page built on it: asked for through the
 * page, all of it ran in one go. `waited`: someone waits for the page, so what the first editor
 * sets up is done on the way too; got ready ahead, that is left for the page's free moments.
 */
function load(waited: boolean) {
  return (waited ? loadEditorForPage() : loadJavaEditor().then(breath))
    .then(() => import('./LobbyWorkspacePage'))
    .then((module) => {
      lobbyWorkspaceModule = module;
      return module;
    });
}

export function loadLobbyWorkspacePage() {
  return load(true);
}

let prepared: Promise<typeof LobbyWorkspaceModule | undefined> | undefined;
/** The wait before the editor made out of sight, for callers that waited for a free moment themselves. */
const soon = 200;

/**
 * The editor's code and the page's, got ready in the room's free moments (while the start is waited
 * for, too), each piece by itself so the room can answer a click in between; then one editor is
 * made out of sight and taken down, which is what the first one on a page costs most. Answers with the page as
 * soon as its code is here (with nothing where there is no real browser).
 */
export function prepareWorkspacePage() {
  if (
    typeof window.matchMedia !== 'function' ||
    /jsdom/i.test(navigator.userAgent)
  )
    return Promise.resolve(undefined);
  return (prepared ??= editorCodeAhead()
    .then(() => load(false))
    .then(
      (page) => {
        void import('../workspace/warmJavaEditor').then(
          (warm) => warm.warmJavaEditor(soon),
          () => undefined,
        );
        return page;
      },
      (failure: unknown) => {
        prepared = undefined;
        throw failure;
      },
    ));
}

const workspaces = aheadOf<Workspace>(4000);
/** One number for a task in a lobby (the same task may stand in many). */
const place = (lobbyId: number, taskId: number) => lobbyId * 1_000_003 + taskId;

/** The saves of a task's text still on their way to the server, the last one per task. */
const saving = new Map<number, Promise<unknown>>();

/** A save of the task's text has been sent (its editor may be left before the answer comes). */
export function noteSaving(
  lobbyId: number,
  taskId: number,
  save: Promise<unknown>,
) {
  const key = place(lobbyId, taskId);
  saving.set(key, save);
  const done = () => {
    if (saving.get(key) === save) saving.delete(key);
  };
  save.then(done, done);
}

/**
 * Asks the server for a task, once the saves of its text are there: left and opened again at once,
 * the task must come back with the last words typed, not as it was a save earlier (the server would
 * then also refuse the next save as made from an old version). Not waited for long.
 */
export function workspaceOnceSaved(
  lobbyId: number,
  taskId: number,
  signal: AbortSignal,
) {
  const key = place(lobbyId, taskId);
  const saved = async () => {
    for (let round = 0; round < 4 && saving.has(key); round++) {
      await saving.get(key)?.catch(() => undefined);
      // The save sent on leaving starts as the one before it ends: its turn first.
      await new Promise((go) => window.setTimeout(go));
    }
  };
  return Promise.race([
    saved(),
    new Promise((go) => window.setTimeout(go, 3000)),
  ]).then(() => lobbyApi.workspace(lobbyId, taskId, signal));
}

/**
 * From the room, at the click on a task (or as the site opens on its address): the page's code and
 * the task as the person left it. Never sooner, as the pointer only rests on the link: asking for a
 * task tells the server, and so the host, that the person has opened it.
 */
export function fetchWorkspaceAhead(lobbyId: number, taskId: number) {
  return Promise.all([
    loadLobbyWorkspacePage(),
    workspaces.fetch(place(lobbyId, taskId), () =>
      workspaceOnceSaved(lobbyId, taskId, new AbortController().signal),
    ),
  ]);
}

/** The task fetched ahead if it has come: the editor is there in the page's first picture. */
export function peekWorkspaceAhead(lobbyId: number, taskId: number) {
  return workspaces.peek(place(lobbyId, taskId));
}

/** The task fetched ahead, for the page opening now: taken once, so a later opening asks anew. */
export function takeWorkspaceAhead(lobbyId: number, taskId: number) {
  return workspaces.take(place(lobbyId, taskId));
}
