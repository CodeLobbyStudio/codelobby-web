import { Gesture } from 'monaco-editor/base/browser/touch.js';
import type { editor, IDisposable } from 'monaco-editor/editor/editor.api.js';

/**
 * A finger on the code moves the page, as it does beside it. Monaco keeps every touch on the text
 * for itself, also when the whole code is in sight and has nowhere to go; on a phone the code fills
 * most of the window, so the page could not be read on from there. Monaco still has the finger
 * where the code is longer than its window, or where the page itself stays put.
 *
 * What it did with the finger is done here then: a tap puts the caret, a sideways move shows the
 * rest of a long line.
 */
export function letFingerScrollPage(
  view: editor.IStandaloneCodeEditor,
): IDisposable {
  // Every file shown has its text made anew.
  let shown = follow(view);
  const changes = view.onDidChangeModel(() => {
    shown.dispose();
    shown = follow(view);
  });
  return {
    dispose() {
      changes.dispose();
      shown.dispose();
    },
  };
}

function follow(view: editor.IStandaloneCodeEditor): IDisposable {
  const text = view.getDomNode()?.querySelector<HTMLElement>('.lines-content');
  if (!text) return { dispose() {} };
  const stop = new AbortController();
  const { signal } = stop;
  let left: IDisposable | undefined;
  let from: { x: number; scroll: number } | undefined;

  function giveBack() {
    left?.dispose();
    left = undefined;
    from = undefined;
  }

  // The browser scrolls up and down; a sideways move comes here.
  text.style.touchAction = 'pan-y pinch-zoom';
  // Before the touch itself, which Monaco looks at next.
  text.addEventListener(
    'pointerdown',
    (event) => {
      giveBack();
      const page = document.scrollingElement;
      if (
        event.pointerType !== 'touch' ||
        !page ||
        page.scrollHeight <= page.clientHeight + 1 ||
        view.getContentHeight() > view.getLayoutInfo().height + 1
      )
        return;
      left = Gesture.ignoreTarget(text);
      from = { x: event.clientX, scroll: view.getScrollLeft() };
    },
    { signal, capture: true },
  );
  text.addEventListener(
    'pointermove',
    (event) => {
      if (from) view.setScrollLeft(from.scroll + from.x - event.clientX);
    },
    { signal },
  );
  for (const end of ['pointerup', 'pointercancel'] as const)
    text.addEventListener(end, () => (from = undefined), { signal });
  text.addEventListener(
    'click',
    (event) => {
      if (!left) return;
      const at = view.getTargetAtClientPoint(event.clientX, event.clientY);
      if (!at?.position) return;
      view.setPosition(at.position);
      view.focus();
    },
    { signal },
  );
  return {
    dispose() {
      stop.abort();
      giveBack();
    },
  };
}
