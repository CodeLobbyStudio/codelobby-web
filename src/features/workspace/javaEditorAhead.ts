import { breath } from './breath';
import { editorCode } from './editorCode';
import { editorCodeAhead } from './editorCodeAhead';

type EditorModule = typeof import('./JavaEditor');

/**
 * The code editor's module once it has come; a live binding. A form with an editor on one of its
 * steps (the lobby and task wizard) is drawn from its own small code at once; the editor's, the
 * biggest there is, comes behind it and is there before the step is reached (JavaEditorWhenHere).
 */
export let javaEditorModule: EditorModule | undefined;

/**
 * What is got ready of the editor in the page's free moments, in pieces of their own (filled in by the editor's own
 * modules as they come): an editor to spare, then what its Java support does with the first code of a page. Most of
 * that is reading the JDK's classes, once for the page.
 */
export const warmParts: (() => void)[] = [];

/**
 * Makes the next editor to be put on the page, before its place on it is drawn (filled in by JavaEditor as it comes):
 * for a page that starts its only editor in pieces.
 */
export const nextEditor: { make?: () => void } = {};

let loading: Promise<EditorModule> | undefined;
/** The wait before the editor made out of sight: its caller has waited for a free moment already. */
const soon = 200;
const listeners = new Set<() => void>();

/** Fetches and runs it once, in two pieces (editorCode); asked again after a failure. */
export function loadJavaEditor() {
  return (loading ??= editorCode()
    .then(() => import('./JavaEditor'))
    .then(
      (module) => {
        javaEditorModule = module;
        for (const tell of listeners) tell();
        return module;
      },
      (failure: unknown) => {
        loading = undefined;
        throw failure;
      },
    ));
}

/**
 * For a page that shows an editor and is being waited for (a task opened by its link, or clicked
 * before anything was got ready): the editor's code in its pieces, then what the first editor of a
 * page sets up (its colours, how wide its letters are), in a moment of its own and not in the frame
 * that draws the page. Got ready ahead, the same is done in the page's free moments
 * (warmJavaEditor).
 */
export async function loadEditorForPage() {
  const module = await loadJavaEditor();
  await breath();
  // Only in a real browser: Monaco's set-up needs what a test page (jsdom) has not.
  if (
    typeof window.matchMedia === 'function' &&
    !/jsdom/i.test(navigator.userAgent)
  ) {
    const { editorParts } = await import('./editorParts');
    try {
      for (const part of editorParts) part();
    } catch {
      // The editor sets it up by itself when it is made.
    }
    await breath();
  }
  return module;
}

/** The same for a page's free moments: nothing of it runs while the person is busy (editorCodeAhead). */
export function loadJavaEditorAhead() {
  return editorCodeAhead().then(loadJavaEditor);
}

/**
 * The same, and then one editor made out of sight and taken down in a free moment: what the first
 * editor on a page costs most is paid there, not when a person opens one (warmJavaEditor; after
 * the editor's own module, whose look it uses). Call it from a free moment of the page.
 */
export function loadJavaEditorWarm() {
  return loadJavaEditorAhead()
    .then(() => import('./warmJavaEditor'))
    .then((warm) => warm.warmJavaEditor(soon));
}

/** Tells when it has come. */
export function onJavaEditor(tell: () => void) {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}
