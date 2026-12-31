import type * as CreateLobbyModule from './CreateLobbyPage';
import type * as EditTaskModule from './EditTaskPage';
import { loadJavaEditor } from '../workspace/javaEditorAhead';

/** The form's module once it has come (until then undefined); a live binding for App. */
export let createLobbyModule: typeof CreateLobbyModule | undefined;

/**
 * Fetches „Utwórz lobby” (also the task form): the form's own code, without the code editor's
 * (javaEditorAhead). Started as the lobby section opens, so that the
 * switch to it draws the form at once: through lazy() alone the panel would first shrink to the
 * loading line and pull the page up, unlike the profile's categories.
 */
export function loadCreateLobbyPage() {
  return import('./CreateLobbyPage').then((module) => {
    createLobbyModule = module;
    return module;
  });
}

/** A saved task's wizard (its module with the form's) once it has come; a live binding for App. */
export let editTaskModule: typeof EditTaskModule | undefined;

/**
 * Fetches the page changing a saved task. Fetched ahead from „Moje zadania” (MyTasksPage), so
 * opening a task draws it at once: through lazy() alone React would first show the loading line
 * and hold the page back for its reveal of suspended content (about 300 ms).
 */
export function loadEditTaskPage() {
  // A saved task opens on its files: its page is ready once the editor's code is here too.
  return Promise.all([import('./EditTaskPage'), loadJavaEditor()]).then(
    ([module]) => {
      editTaskModule = module;
      return module;
    },
  );
}
