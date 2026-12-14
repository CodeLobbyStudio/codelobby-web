import { editor, Range } from 'monaco-editor/editor/editor.api.js';
import { wantsStill } from './motion';
import { changesTo, type Change } from './tryChanges';

/** What the show needs otherwise than the lobby has it: its lists open only where it says so. */
const inShow: editor.IEditorOptions = {
  cursorSmoothCaretAnimation: 'on',
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
  // The same word lit in ten places, for a blink, at every move of the caret.
  occurrencesHighlight: 'off',
  selectionHighlight: false,
  // Beside the code only errors are marked, as in the picture that stands here before the editor.
  hideCursorInOverviewRuler: true,
  overviewRulerBorder: false,
  // It would keep five lines around the caret and move all the code at the first key.
  stickyScroll: { enabled: false },
  smoothScrolling: true,
  // The wheel over it moves the page, as everywhere around it.
  scrollbar: { handleMouseWheel: false },
};
const inLobby: editor.IEditorOptions = {
  cursorSmoothCaretAnimation: 'off',
  quickSuggestions: { other: 'on', comments: 'off', strings: 'off' },
  suggestOnTriggerCharacters: true,
  occurrencesHighlight: 'singleFile',
  selectionHighlight: true,
  hideCursorInOverviewRuler: false,
  overviewRulerBorder: true,
  stickyScroll: { enabled: true },
  smoothScrolling: false,
  scrollbar: { handleMouseWheel: true },
};
export const setShowing = (view: editor.ICodeEditor, shows: boolean) =>
  view.updateOptions(shows ? inShow : inLobby);

type Hints = editor.IEditorContribution & {
  model: { trigger: (how: { auto: boolean }) => void };
  cancelSuggestWidget: () => void;
  selectNextSuggestion: () => void;
};
const hintsOf = (view: editor.ICodeEditor) =>
  view.getContribution<Hints>('editor.contrib.suggestController');

/** The list of hints. The editor's own command for it takes the focus too, this does not. */
export const openHints = (view: editor.ICodeEditor) =>
  hintsOf(view)?.model.trigger({ auto: false });

export const nextHint = (view: editor.ICodeEditor) =>
  hintsOf(view)?.selectNextSuggestion();

const openPopups = () =>
  [
    ...document.querySelectorAll<HTMLElement>(
      '.suggest-widget, .monaco-resizable-hover',
    ),
  ].filter((one) => one.getClientRects().length);
export const popupsOpen = () => openPopups().length > 0;

/** Where the page begins under the site's bar. */
const pageTop = () =>
  document.querySelector('.site-header--sticky')?.getBoundingClientRect()
    .bottom ?? 0;
/** No nearer to the top of the screen than this the editor puts a popup, however far its line is. */
const popupTop = 22;

/** Whether the line the popups belong to has gone up, out of the screen. */
function lineGone(view: editor.ICodeEditor) {
  const code = view.getDomNode()?.getBoundingClientRect();
  const line = view.getPosition()?.lineNumber;
  if (!code || !line) return false;
  const top = code.top + view.getTopForLineNumber(line) - view.getScrollTop();
  return (
    top < pageTop() ||
    openPopups().some((one) => one.getBoundingClientRect().top <= popupTop + 1)
  );
}

/**
 * The popups are fixed to the screen, in a layer of their own. During the show that layer lies on the
 * page as far down as it was scrolled when they were placed, so they go with the code when it moves.
 * The editor would stop them at the top of the screen, over the rest of the page: there they are out
 * of sight until their line comes back.
 */
export function popupsOnPage(view: editor.ICodeEditor, on = true) {
  const down = on ? `translateY(${window.scrollY}px)` : '';
  for (const layer of document.querySelectorAll<HTMLElement>(
    '.java-editor-widgets',
  )) {
    if (layer.style.transform !== down) {
      layer.style.transform = down;
      // Placed again from where the page is now.
      if (popupsOpen()) view.render(true);
    }
    layer.toggleAttribute('data-away', on && lineGone(view));
  }
}

/** Also the list asked for a moment ago, that has not opened yet. */
export const closePopups = (view: editor.ICodeEditor) => {
  hintsOf(view)?.cancelSuggestWidget();
  view.trigger('try', 'editor.action.hideHover', {});
};

/** The list and the explanation go out softly; whether there was anything to go. */
export function fadePopups(view: editor.ICodeEditor) {
  const open = openPopups();
  if (!open.length || wantsStill()) {
    closePopups(view);
    return false;
  }
  for (const one of open) {
    const going = one.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 120,
      easing: 'ease-out',
      fill: 'forwards',
    });
    going.onfinish = () => {
      closePopups(view);
      going.cancel();
    };
  }
  return true;
}

const apply = (model: editor.ITextModel, changes: Change[]) =>
  model.pushEditOperations(
    null,
    changes.map(({ from, to, text }) => ({
      range: Range.fromPositions(
        model.getPositionAt(from),
        model.getPositionAt(to),
      ),
      text,
    })),
    () => null,
  );

/** How many letters go at once, so that any line is gone in about a quarter of a second. */
export function biteFor(view: editor.ICodeEditor, code: string) {
  const longest = changesTo(view.getValue(), code).map(
    ({ from, to }) => to - from,
  );
  return Math.max(1, Math.ceil(Math.max(0, ...longest) / 9));
}

const manyLines = (old: string, { from, to }: Change) =>
  old.slice(from, to).includes('\n');

/** Whole lines that are about to be taken back go out first; whether there are any. */
export function fadeLines(view: editor.ICodeEditor, code: string) {
  if (wantsStill()) return false;
  const model = view.getModel()!;
  const old = model.getValue();
  const going = changesTo(old, code).filter((one) => manyLines(old, one));
  const lines = placed(view, rows(view, '.view-lines > .view-line'));
  for (const { from, to } of going) {
    const first = model.getPositionAt(from).lineNumber;
    const { lineNumber, column } = model.getPositionAt(to);
    const last = column === 1 ? lineNumber - 1 : lineNumber;
    for (const [row, line] of lines) {
      // They come back by themselves, should the show be stopped just now.
      if (line >= first && line <= last)
        row.animate(
          [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }],
          400,
        );
    }
  }
  return going.length > 0;
}

/** Takes back what was written, a few letters at once; false when nothing is left of it. */
export function takeBack(
  view: editor.ICodeEditor,
  code: string,
  letters: number,
) {
  const model = view.getModel()!;
  const old = model.getValue();
  const changes = changesTo(old, code);
  const written = changes.at(-1);
  if (!written || wantsStill()) return false;
  const lines = changes.filter((one) => manyLines(old, one));
  if (lines.length) {
    sliding(view, () => {
      apply(model, lines);
      if (lines.includes(written)) {
        // The import above it may have just gone too.
        const gone = model.getValueLength() - old.length;
        const { from, to, text } = written;
        const above = gone - (text.length - (to - from));
        view.setPosition(model.getPositionAt(from + above));
      }
      view.setScrollTop(0);
    });
    return true;
  }
  const { from, to, text } = written;
  // Something other than it wrote: that goes in one move (put).
  if (text || from === to) return false;
  const left = Math.max(from, to - letters);
  apply(model, [{ from: left, to, text: '' }]);
  view.setPosition(model.getPositionAt(left));
  return true;
}

/** Another code in the editor, changed only where it differs: nothing else in it blinks. */
export function put(view: editor.ICodeEditor, code: string, at: number) {
  const model = view.getModel()!;
  view.trigger('try', 'leaveSnippet', {});
  const changes = changesTo(model.getValue(), code);
  const change = () => {
    if (changes.length) apply(model, changes);
    view.setPosition(model.getPositionAt(at));
    view.setScrollPosition({ scrollTop: 0, scrollLeft: 0 });
  };
  if (changes.length) sliding(view, change);
  else change();
}

/** What ends a line: put there without a phone's narrow code going sideways to show it. */
export function putAtCaret(view: editor.ICodeEditor, text: string) {
  const model = view.getModel()!;
  const at = model.getOffsetAt(view.getPosition()!);
  apply(model, [{ from: at, to: at, text }]);
  view.setPosition(model.getPositionAt(at + text.length));
}

const rows = (view: editor.ICodeEditor, which: string) =>
  view.getDomNode()?.querySelectorAll<HTMLElement>(which) ?? [];

/** Which line of the code a row of the editor stands for. */
function lineOf(view: editor.ICodeEditor, row: HTMLElement) {
  const top = view.getTopForLineNumber(1);
  const height = view.getBottomForLineNumber(1) - top;
  return Math.round((row.offsetTop - top) / height) + 1;
}

/**
 * Rows with their lines. All are read before any is moved: read in between, each one would make the
 * browser lay the code out again.
 */
const placed = (view: editor.ICodeEditor, some: Iterable<HTMLElement>) =>
  Array.from(some, (row) => [row, lineOf(view, row)] as const);

const soft = 'cubic-bezier(0.22, 0.8, 0.24, 1)';
const slideMs = 280;

/**
 * A change that brings or takes whole lines: the code under them slides to its new place, and only
 * then the new lines come in there. Without it the lower half of the code would jump. Says which
 * lines came.
 */
export function sliding(
  view: editor.ICodeEditor,
  change: () => void,
): readonly number[] {
  const model = view.getModel()!;
  const made: editor.IModelContentChange[] = [];
  const watch = model.onDidChangeContent(({ changes }) =>
    made.push(...changes),
  );
  change();
  watch.dispose();

  const came: number[] = [];
  const moves: { from: number; by: number }[] = [];
  let moved = 0;
  made.sort((a, b) => a.range.startLineNumber - b.range.startLineNumber);
  for (const { range, text } of made) {
    const added = text.split('\n').length - 1;
    const by = added - (range.endLineNumber - range.startLineNumber);
    const whole =
      range.startColumn === 1 &&
      (text ? text.endsWith('\n') : range.endColumn === 1);
    const first = range.startLineNumber + moved + (whole ? 0 : 1);
    for (let line = first; line < first + added; line++) came.push(line);
    if (by) moves.push({ from: first + added, by });
    moved += by;
  }
  const page = view.getDomNode();
  if (!moves.length || wantsStill() || !page?.animate) return came;

  view.render(true);
  const height = view.getBottomForLineNumber(1) - view.getTopForLineNumber(1);
  const began = performance.now();
  const move = ([row, line]: readonly [HTMLElement, number]) => {
    const by = moves.reduce(
      (sum, one) => (line >= one.from ? sum + one.by : sum),
      0,
    );
    const moving = came.includes(line)
      ? row.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 200,
          delay: 130,
          fill: 'backwards',
        })
      : by &&
        row.animate(
          [
            { transform: `translateY(${-by * height}px)` },
            { transform: 'none' },
          ],
          { duration: slideMs, easing: soft },
        );
    if (moving) moving.currentTime = performance.now() - began;
  };
  placed(view, rows(view, '.view-lines > *, .view-overlays > *')).forEach(move);
  // The editor makes a row anew when its colours come: it goes on from where the old one was.
  const anew = new MutationObserver((records) => {
    const added = records
      .filter(({ target }) =>
        (target as HTMLElement).matches('.view-lines, .view-overlays'),
      )
      .flatMap(({ addedNodes }) => [...addedNodes])
      .filter((row) => row instanceof HTMLElement);
    placed(view, added).forEach(move);
  });
  anew.observe(page, { childList: true, subtree: true });
  window.setTimeout(() => anew.disconnect(), slideMs + 60);
  return came;
}

/** Lights up for a moment a line the editor has written by itself. */
export function lightUp(
  view: editor.ICodeEditor,
  frame: HTMLElement,
  line: number,
) {
  const { contentLeft, contentWidth, verticalScrollbarWidth } =
    view.getLayoutInfo();
  const light = document.createElement('i');
  light.className = 'home-try-light';
  const top = view.getTopForLineNumber(line) - view.getScrollTop();
  const end = view.getBottomForLineNumber(line) - view.getScrollTop();
  light.style.cssText = `top:${top}px;height:${end - top}px;left:${contentLeft}px;width:${contentWidth - verticalScrollbarWidth}px`;
  light.onanimationend = () => light.remove();
  frame.append(light);
}
export const lightsOut = (frame: HTMLElement) => {
  for (const light of frame.querySelectorAll('.home-try-light')) light.remove();
};
