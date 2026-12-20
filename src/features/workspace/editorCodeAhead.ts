import { editorCode } from './editorCode';
import { fetchEditorFiles } from './editorFiles';
import { whenSettled } from './whenIdle';

/** The next moment when the person is still and nothing moves. */
const calm = () =>
  new Promise<void>((go) => {
    whenSettled(go, 0, 3000);
  });

/**
 * The code editor's code for a page nobody has asked an editor of yet: fetched first, and each of its
 * pieces run only while the person is still, so it never stops a page being scrolled. Ends in such a
 * moment too: the caller's own module, with the rest of the editor, is run in it. Someone who opens an
 * editor sooner does not wait for this (editorCode, loadJavaEditor).
 */
export async function editorCodeAhead() {
  await fetchEditorFiles();
  await calm();
  await editorCode();
  await calm();
}
