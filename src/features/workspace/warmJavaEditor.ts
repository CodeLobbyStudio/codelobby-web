import { editor } from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/languages/definitions/java/register.js';
import 'monaco-editor/languages/definitions/java/java.js';
import {
  editorFontFace,
  editorFontHere,
  editorFontOptions,
  remeasureWhenFontComes,
} from './editorFont';
import { editorParts } from './editorParts';
import { warmParts } from './javaEditorAhead';
import { whenIdle, whenSettled } from './whenIdle';

let warmed = false;

/**
 * Gets the code editor ready ahead, in the page's free moments, so the first one shown (the
 * files step of the lobby wizard) does not stop the page for a moment: the code font and the
 * icon font are fetched, Java's colouring is loaded, and one editor is made out of sight, given a
 * file and taken down (what Monaco sets up once per page), and the editor's Java support reads some code, each
 * in a moment of its own. Only once per page; nothing is shown.
 * `delay`: how long to wait first, on top of the person being still: short when the caller has
 * itself waited for a free moment, the usual one when it was started by a pointer on a link (the
 * click may follow at once).
 */
export function warmJavaEditor(delay = 900) {
  // Only in a real browser: Monaco's set-up needs what a test page (jsdom) has not.
  if (
    warmed ||
    typeof document === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    /jsdom/i.test(navigator.userAgent)
  )
    return;
  warmed = true;
  whenSettled(() => {
    void document.fonts?.load('16px codicon').catch(() => undefined);
    // The editor is made once its font is here: what Monaco measures then is kept for every later
    // editor, and measured with a stand-in font it would be wrong for them.
    // A font that does not come is not waited for long: measured without it, the characters are
    // measured again when it has come (remeasureWhenFontComes).
    const font = Promise.race([
      Promise.resolve(document.fonts?.load(editorFontFace)).catch(
        () => undefined,
      ),
      new Promise((go) => window.setTimeout(go, 3000)),
    ]);
    void Promise.all([
      font,
      editor.colorize('public class Warm {\n}\n', 'java', {}),
    ])
      // Its font may have taken a while: the person is waited for again, before each piece.
      .then(() => {
        const pieces = [...editorParts, makeAndTakeDown, ...warmParts];
        const next = () => {
          try {
            pieces.shift()?.();
          } catch {
            // The editor does the same by itself when it is opened.
          }
          if (pieces.length) whenSettled(next, 0);
        };
        whenSettled(next, 0);
      })
      .catch(() => undefined);
  }, delay);
}

function makeAndTakeDown() {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:640px;height:240px;visibility:hidden;pointer-events:none;contain:strict';
  document.body.append(host);
  const model = editor.createModel('public class Warm {\n}\n', 'java');
  const fontHere = editorFontHere();
  // The page's own theme: a different one would recolour the editors already on the page.
  // Without its file at first: made and filled at once, it held the page twice as long.
  const view = editor.create(host, {
    model: null,
    theme: 'intellij-dark',
    minimap: { enabled: false },
    // The real editors' font: its characters are measured here, once for the page.
    ...editorFontOptions,
  });
  remeasureWhenFontComes(fontHere, () => editor.remeasureFonts());
  whenSettled(() => {
    view.setModel(model);
    whenIdle(() => {
      view.dispose();
      model.dispose();
      host.remove();
    });
  }, 0);
}
