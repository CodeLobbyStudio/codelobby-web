import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentProps,
} from 'react';
import type { JavaEditor } from './JavaEditor';
import {
  javaEditorModule,
  loadJavaEditor,
  onJavaEditor,
} from './javaEditorAhead';

const here = () => javaEditorModule !== undefined;

/**
 * The code editor in a page that does not wait for the editor's code: drawn at once when the code
 * is here (the usual case: it is fetched behind the page's first step), and until then the
 * editor's own empty box, in the same place and of the same size, so nothing moves when it comes.
 * Code that did not come (the connection dropped, a new version replaced the file) is asked for
 * again, at longer and longer waits and at once when the connection is back, and the box says so.
 */
export function JavaEditorWhenHere(props: ComponentProps<typeof JavaEditor>) {
  const ready = useSyncExternalStore(onJavaEditor, here);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (ready) return;
    let wait = 2000;
    let timer = 0;
    let gone = false;
    const ask = () => {
      window.clearTimeout(timer);
      loadJavaEditor().catch(() => {
        if (gone) return;
        setFailed(true);
        timer = window.setTimeout(ask, wait);
        wait = Math.min(wait * 2, 30_000);
      });
    };
    ask();
    window.addEventListener('online', ask);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      window.removeEventListener('online', ask);
    };
  }, [ready]);
  const Editor = javaEditorModule?.JavaEditor;
  return Editor ? (
    <Editor {...props} />
  ) : (
    <div className="workspace-editor" translate="no">
      {failed && (
        <p className="workspace-editor-waiting" role="status">
          Nie udało się wczytać edytora kodu. Ponawiam próbę…
        </p>
      )}
    </div>
  );
}
