import { loadJavaEditor } from './javaEditorAhead';

type WorkspaceModule = typeof import('./TaskWorkspace');

/**
 * The participant's whole editor page once it has come; a live binding. The task creator shows it
 * as the preview, and is drawn without waiting for it (its code editor is the biggest part).
 */
export let taskWorkspaceModule: WorkspaceModule | undefined;

let loading: Promise<WorkspaceModule> | undefined;
const listeners = new Set<() => void>();

/** Fetches and runs it once, after the code editor it is made of; asked again after a failure. */
export function loadTaskWorkspace() {
  return (loading ??= loadJavaEditor()
    .then(() => import('./TaskWorkspace'))
    .then(
      (module) => {
        taskWorkspaceModule = module;
        for (const tell of listeners) tell();
        return module;
      },
      (failure: unknown) => {
        loading = undefined;
        throw failure;
      },
    ));
}

/** Tells when it has come. */
export function onTaskWorkspace(tell: () => void) {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}
