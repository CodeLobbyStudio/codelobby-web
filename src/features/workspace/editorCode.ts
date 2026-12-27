import { breath } from './breath';
import { fetchEditorFiles } from './editorFiles';

let run: Promise<void> | undefined;

/**
 * The code editor's own code, the biggest there is, fetched and run ahead of what is built on it. Its
 * files are all asked for at once; the heaviest of them (Monaco's services) is run here, by itself,
 * with a breath after it. Run in one go with the editor and the page that shows it, it held a slow
 * computer for 0.7 s, also under one who opened a task by its link or clicked it at once. Once per
 * page; asked again after a failure.
 */
export function editorCode() {
  if (!run) {
    void fetchEditorFiles();
    const pieces = (async () => {
      await import('./editorParts');
      await breath();
    })();
    run = pieces;
    pieces.catch(() => {
      if (run === pieces) run = undefined;
    });
  }
  return run;
}
