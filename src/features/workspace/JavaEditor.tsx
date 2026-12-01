import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  editor,
  KeyCode,
  KeyMod,
  Uri,
} from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/languages/definitions/java/register.js';
// What register.js would fetch when the first Java file is shown: here, in the editor's own file.
import 'monaco-editor/languages/definitions/java/java.js';
import 'monaco-editor/editor/contrib/suggest/browser/suggestController.js';
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js';
import 'monaco-editor/editor/contrib/find/browser/findController.js';
import 'monaco-editor/editor/contrib/folding/browser/folding.js';
import 'monaco-editor/editor/contrib/format/browser/formatActions.js';
import 'monaco-editor/editor/contrib/gotoError/browser/gotoError.js';
import 'monaco-editor/editor/contrib/hover/browser/hoverContribution.js';
import 'monaco-editor/editor/contrib/parameterHints/browser/parameterHints.js';
import 'monaco-editor/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js';
import 'monaco-editor/editor/contrib/semanticTokens/browser/documentSemanticTokens.js';
import 'monaco-editor/editor/contrib/semanticTokens/browser/viewportSemanticTokens.js';
import 'monaco-editor/editor/contrib/comment/browser/comment.js';
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations.js';
import 'monaco-editor/editor/contrib/wordOperations/browser/wordOperations.js';
import 'monaco-editor/editor/contrib/wordHighlighter/browser/wordHighlighter.js';
import 'monaco-editor/editor/contrib/smartSelect/browser/smartSelect.js';
import 'monaco-editor/editor/contrib/cursorUndo/browser/cursorUndo.js';
import 'monaco-editor/editor/contrib/multicursor/browser/multicursor.js';
import { CodeKeys } from './CodeKeys';
import {
  editorFontHere,
  editorFontOptions,
  editorScale,
  narrowScreen,
  remeasureWhenFontComes,
} from './editorFont';
import '../../app/codeFont.css';
import { StandaloneServices } from 'monaco-editor/editor/standalone/browser/standaloneServices.js';
import { IStorageService } from 'monaco-editor/platform/storage/common/storage.js';
import 'monaco-editor/editor/contrib/inlayHints/browser/inlayHintsContribution.js';
import 'monaco-editor/editor/contrib/codeAction/browser/codeActionContributions.js';
import 'monaco-editor/editor/contrib/indentation/browser/indentation.js';
import 'monaco-editor/editor/contrib/gotoSymbol/browser/goToCommands.js';
import 'monaco-editor/editor/contrib/gotoSymbol/browser/link/goToDefinitionAtPosition.js';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import { letFingerScrollPage } from './fingerScroll';
import { completedLine } from './java/completeStatement';
import { lineIndents } from './java/reindent';
import { connectJavaLanguageServer } from './javaLanguageClient';
import { whenIdle, whenSettled } from './whenIdle';
import {
  hurryMs,
  registerJavaIntelligence,
  type RemoteCompletion,
} from './javaIntelligence';
import { nextEditor, warmParts } from './javaEditorAhead';
// The last import of all: its rules correct Monaco's own and must stand behind them (see the file).
import './java-editor-widgets.css';

globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };

// First of what is got ready ahead: the editor somebody will open, and after it always the next one.
warmParts.unshift(() => {
  keepsSpare = true;
  makeSpare();
});
nextEditor.make = makeSpare;

// The completion popup starts as wide as IntelliJ's (Monaco's default is 430px). The size is
// kept in Monaco's in-memory storage, where resizing the popup also stores it.
{
  const storage = StandaloneServices.get<{
    get(key: string, scope: number): string | undefined;
    store(key: string, value: string, scope: number, target: number): void;
  }>(IStorageService);
  const key = 'suggestWidget.size/vs.editor.ICodeEditor/false';
  if (!storage.get(key, 0))
    storage.store(
      key,
      JSON.stringify({
        width: 560,
        height: 12 * Math.round(24 * editorScale) + 24,
      }),
      0,
      1,
    );
}

/** IntelliJ IDEA's Dark editor scheme (New UI): syntax, semantic and widget colors. */
editor.defineTheme('intellij-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: '', foreground: 'BCBEC4', background: '1E1F22' },
    { token: 'identifier', foreground: 'BCBEC4' },
    { token: 'type', foreground: 'BCBEC4' },
    { token: 'delimiter', foreground: 'BCBEC4' },
    { token: 'keyword', foreground: 'CF8E6D' },
    { token: 'string', foreground: '6AAB73' },
    { token: 'string.escape', foreground: 'CF8E6D' },
    { token: 'string.invalid', foreground: '6AAB73' },
    { token: 'number', foreground: '2AACB8' },
    { token: 'comment', foreground: '7A7E85' },
    { token: 'comment.doc', foreground: '5F826B', fontStyle: 'italic' },
    { token: 'annotation', foreground: 'B3AE60' },
    { token: 'method', foreground: 'BCBEC4' },
    { token: 'method.static', foreground: 'BCBEC4', fontStyle: 'italic' },
    { token: 'method.declaration', foreground: '56A8F5' },
    {
      token: 'method.declaration.static',
      foreground: '56A8F5',
      fontStyle: 'italic',
    },
    { token: 'property', foreground: 'C77DBB' },
    { token: 'property.static', foreground: 'C77DBB', fontStyle: 'italic' },
    { token: 'property.declaration', foreground: 'C77DBB' },
    {
      token: 'property.declaration.static',
      foreground: 'C77DBB',
      fontStyle: 'italic',
    },
    { token: 'enumMember', foreground: 'C77DBB', fontStyle: 'italic' },
    { token: 'typeParameter', foreground: '16BAAC' },
    { token: 'variable.declaration.unused', foreground: '6F737A' },
  ],
  colors: {
    'editor.background': '#1E1F22',
    'editor.foreground': '#BCBEC4',
    'editorGutter.background': '#1E1F22',
    'editor.lineHighlightBackground': '#26282E',
    'editor.lineHighlightBorder': '#00000000',
    'editor.selectionBackground': '#214283',
    'editor.inactiveSelectionBackground': '#21428380',
    'editor.selectionHighlightBackground': '#2E3B5480',
    'editor.wordHighlightBackground': '#373B44',
    'editor.wordHighlightStrongBackground': '#45392F',
    'editor.wordHighlightTextBackground': '#373B44',
    'editor.findMatchBackground': '#32593D',
    'editor.findMatchHighlightBackground': '#2D543F80',
    'editorCursor.foreground': '#CED0D6',
    'editorLineNumber.foreground': '#4B5059',
    'editorLineNumber.activeForeground': '#A1A3AB',
    'editorIndentGuide.background1': '#313438',
    'editorIndentGuide.activeBackground1': '#4B4E55',
    'editorWhitespace.foreground': '#6F737A50',
    'editorBracketMatch.background': '#43454A',
    'editorBracketMatch.border': '#00000000',
    'editorError.foreground': '#F75464',
    'editorWarning.foreground': '#E0BB65',
    'editorWidget.background': '#2B2D30',
    'editorWidget.foreground': '#DFE1E5',
    'editorWidget.border': '#43454A',
    'editorHoverWidget.background': '#2B2D30',
    'editorHoverWidget.border': '#43454A',
    'editorSuggestWidget.background': '#2B2D30',
    'editorSuggestWidget.border': '#323438',
    'editorSuggestWidget.foreground': '#B4B8BF',
    // The selection is drawn by workspace.css, inset and rounded as in IntelliJ.
    'editorSuggestWidget.selectedBackground': '#00000000',
    'editorSuggestWidget.selectedForeground': '#B4B8BF',
    'editorSuggestWidget.highlightForeground': '#548AF7',
    'editorSuggestWidget.focusHighlightForeground': '#548AF7',
    'list.hoverBackground': '#393B40',
    'editorInlayHint.foreground': '#8C8F94',
    'editorInlayHint.background': '#2E3034',
    'editorInlayHint.parameterForeground': '#8C8F94',
    'editorInlayHint.parameterBackground': '#2E3034',
    // Code Vision ("8 usages") is plain gray text in IntelliJ.
    'editorInlayHint.typeForeground': '#6F737A',
    'editorInlayHint.typeBackground': '#00000000',
    'editorLink.activeForeground': '#548AF7',
    focusBorder: '#00000000',
    'scrollbarSlider.background': '#4E515766',
    'scrollbarSlider.hoverBackground': '#5A5D6399',
    'scrollbarSlider.activeBackground': '#5A5D63CC',
  },
});

/** Monaco's own switch (toggleTabFocusMode): after it Tab leaves the code instead of indenting. */
const tabKeyHint = `${
  /Mac|iPhone|iPad/.test(navigator.platform) ? 'Ctrl+Shift+M' : 'Ctrl+M'
}, a potem Tab: wyjście z kodu`;

/**
 * Tab pressed by someone who came to the code with the keyboard (or found the caret there) may be
 * meant to go on: how to is then said in the editor's corner, until the next key or a moment later.
 * Who clicked into the code came to write.
 */
function explainTabKey(
  view: editor.IStandaloneCodeEditor,
  host: HTMLElement,
  widgets: HTMLElement,
) {
  let pointer = false;
  let timer = 0;
  let hint: HTMLElement | undefined;
  const hide = () => {
    window.clearTimeout(timer);
    hint?.remove();
    hint = undefined;
  };
  const press = () => {
    pointer = true;
    hide();
  };
  host.addEventListener('pointerdown', press, true);
  const keys = view.onKeyDown(({ keyCode, ctrlKey, altKey, metaKey }) => {
    if (
      [KeyCode.Ctrl, KeyCode.Shift, KeyCode.Alt, KeyCode.Meta].includes(keyCode)
    )
      return;
    hide();
    if (
      keyCode !== KeyCode.Tab ||
      pointer ||
      ctrlKey ||
      altKey ||
      metaKey ||
      view.getOption(editor.EditorOption.readOnly) ||
      view.getOption(editor.EditorOption.tabFocusMode) ||
      widgets.querySelector('.suggest-widget.visible')
    )
      return;
    hint = document.createElement('div');
    hint.className = 'java-editor-key-hint';
    // Read out with the editor's name already.
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = tabKeyHint;
    host.append(hint);
    timer = window.setTimeout(hide, 6000);
  });
  const blur = view.onDidBlurEditorText(() => {
    pointer = false;
    hide();
  });
  return {
    dispose() {
      hide();
      host.removeEventListener('pointerdown', press, true);
      keys.dispose();
      blur.dispose();
    },
  };
}

/**
 * On a Polish keyboard Ctrl with the left Alt and L types „ł”, as AltGr does. In IntelliJ that is
 * its own shortcut (AltGr alone types the letter), so here too.
 */
function reformatWithLeftAlt(
  view: editor.IStandaloneCodeEditor,
  host: HTMLElement,
) {
  const held = new Set<string>();
  const down = (event: KeyboardEvent) => {
    held.add(event.code);
    const control = held.has('ControlLeft') || held.has('ControlRight');
    if (
      event.code !== 'KeyL' ||
      !event.getModifierState('AltGraph') ||
      !control ||
      !held.has('AltLeft') ||
      held.has('AltRight') ||
      !view.hasTextFocus() ||
      view.getOption(editor.EditorOption.readOnly)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    reformat(view);
  };
  const up = (event: KeyboardEvent) => held.delete(event.code);
  const forget = () => held.clear();
  host.addEventListener('keydown', down, true);
  host.addEventListener('keyup', up, true);
  window.addEventListener('blur', forget);
  return {
    dispose() {
      host.removeEventListener('keydown', down, true);
      host.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', forget);
    },
  };
}

/** Ctrl+Shift+Enter: finishes the statement (closing parentheses and ";") or opens a block. */
function completeStatement(view: editor.ICodeEditor) {
  const model = view.getModel();
  const position = view.getPosition();
  if (!model || !position) return;
  const { lineNumber } = position;
  const line = model.getLineContent(lineNumber);
  const { closed, ends } = completedLine(line);
  if (ends !== 'nothing') {
    const indent = /^\s*/.exec(line)![0];
    const { insertSpaces, indentSize } = model.getOptions();
    const inner = indent + (insertSpaces ? ' '.repeat(indentSize) : '\t');
    view.executeEdits('completeStatement', [
      {
        range: {
          startLineNumber: lineNumber,
          startColumn: 1,
          endLineNumber: lineNumber,
          endColumn: line.length + 1,
        },
        text:
          ends === 'block' ? `${closed} {\n${inner}\n${indent}}` : `${closed};`,
      },
    ]);
    if (ends === 'block') {
      view.setPosition({
        lineNumber: lineNumber + 1,
        column: inner.length + 1,
      });
      return;
    }
    view.setPosition({ lineNumber, column: closed.length + 2 });
  }
  view.trigger('keyboard', 'editor.action.insertLineAfter', null);
}

/**
 * Ctrl+Alt+L: the code formatted by the language server, or without one its lines indented anew,
 * as IntelliJ indents them (only the selected ones, when some are).
 */
function reformat(view: editor.ICodeEditor) {
  const format = view.getAction('editor.action.formatDocument');
  if (format?.isSupported()) {
    void format.run();
    return;
  }
  const model = view.getModel();
  const chosen = view.getSelection();
  if (!model || !chosen) return;
  const { insertSpaces, indentSize } = model.getOptions();
  const wanted = lineIndents(
    model.getValue(editor.EndOfLinePreference.LF),
    indentSize,
  );
  const edits: editor.IIdentifiedSingleEditOperation[] = [];
  wanted.forEach((columns, index) => {
    const lineNumber = index + 1;
    if (
      columns === undefined ||
      (!chosen.isEmpty() &&
        (lineNumber < chosen.startLineNumber ||
          lineNumber > chosen.endLineNumber))
    )
      return;
    const now = /^\s*/.exec(model.getLineContent(lineNumber))![0];
    const text = insertSpaces
      ? ' '.repeat(columns)
      : '\t'.repeat(Math.floor(columns / indentSize)) +
        ' '.repeat(columns % indentSize);
    if (text !== now)
      edits.push({
        range: {
          startLineNumber: lineNumber,
          startColumn: 1,
          endLineNumber: lineNumber,
          endColumn: now.length + 1,
        },
        text,
      });
  });
  if (!edits.length) return;
  view.pushUndoStop();
  view.executeEdits('reformat', edits);
  view.pushUndoStop();
}

/** IntelliJ IDEA's Windows keymap for the editing actions Monaco has. */
const intellijKeys: {
  id: string;
  label: string;
  keys: number[];
  run: (view: editor.ICodeEditor) => void;
  context?: string;
}[] = [
  {
    id: 'intellij.duplicate',
    label: 'Duplikuj linię',
    keys: [KeyMod.CtrlCmd | KeyCode.KeyD],
    run: (view) =>
      view.trigger('keyboard', 'editor.action.copyLinesDownAction', null),
  },
  {
    id: 'intellij.deleteLine',
    label: 'Usuń linię',
    keys: [KeyMod.CtrlCmd | KeyCode.KeyY],
    run: (view) => view.trigger('keyboard', 'editor.action.deleteLines', null),
  },
  {
    id: 'intellij.moveUp',
    label: 'Przesuń linię w górę',
    keys: [KeyMod.Shift | KeyMod.Alt | KeyCode.UpArrow],
    run: (view) =>
      view.trigger('keyboard', 'editor.action.moveLinesUpAction', null),
  },
  {
    id: 'intellij.moveDown',
    label: 'Przesuń linię w dół',
    keys: [KeyMod.Shift | KeyMod.Alt | KeyCode.DownArrow],
    run: (view) =>
      view.trigger('keyboard', 'editor.action.moveLinesDownAction', null),
  },
  {
    id: 'intellij.blockComment',
    label: 'Komentarz blokowy',
    keys: [KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.Slash],
    run: (view) => view.trigger('keyboard', 'editor.action.blockComment', null),
  },
  {
    id: 'intellij.newLineBelow',
    label: 'Nowa linia poniżej',
    keys: [KeyMod.Shift | KeyCode.Enter],
    run: (view) =>
      view.trigger('keyboard', 'editor.action.insertLineAfter', null),
    // In the code only: in the find box Shift+Enter goes to the match before.
    context: 'editorTextFocus && !suggestWidgetVisible',
  },
  {
    id: 'intellij.newLineAbove',
    label: 'Nowa linia powyżej',
    keys: [KeyMod.CtrlCmd | KeyMod.Alt | KeyCode.Enter],
    run: (view) =>
      view.trigger('keyboard', 'editor.action.insertLineBefore', null),
  },
  {
    // In a template Enter goes to its next field, as Tab does (fori: i, then the limit).
    id: 'intellij.nextTemplateField',
    label: 'Następne pole szablonu',
    keys: [KeyCode.Enter],
    run: (view) =>
      view.trigger('keyboard', 'jumpToNextSnippetPlaceholder', null),
    context:
      'editorTextFocus && inSnippetMode && hasNextTabstop && !suggestWidgetVisible',
  },
  {
    id: 'intellij.completeStatement',
    label: 'Dokończ instrukcję',
    keys: [KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.Enter],
    run: completeStatement,
    context: 'editorTextFocus && !suggestWidgetVisible',
  },
  {
    id: 'intellij.parameterInfo',
    label: 'Informacje o parametrach',
    keys: [KeyMod.CtrlCmd | KeyCode.KeyP],
    run: (view) =>
      view.trigger('keyboard', 'editor.action.triggerParameterHints', null),
  },
  {
    id: 'intellij.declaration',
    label: 'Przejdź do deklaracji',
    keys: [KeyMod.CtrlCmd | KeyCode.KeyB],
    run: (view) =>
      view.trigger('keyboard', 'editor.action.revealDefinition', null),
  },
  {
    id: 'intellij.quickFix',
    label: 'Pokaż poprawki',
    keys: [KeyMod.Alt | KeyCode.Enter],
    run: (view) => view.trigger('keyboard', 'editor.action.quickFix', null),
  },
  {
    id: 'intellij.reformat',
    label: 'Formatuj kod',
    keys: [
      KeyMod.CtrlCmd | KeyMod.Alt | KeyCode.KeyL,
      KeyMod.Shift | KeyMod.Alt | KeyCode.KeyF,
    ],
    run: reformat,
  },
  {
    id: 'intellij.acceptWithDot',
    label: 'Wybierz podpowiedź i wstaw kropkę',
    keys: [KeyMod.CtrlCmd | KeyCode.Period],
    run: (view) => {
      view.trigger('keyboard', 'acceptSelectedSuggestion', {});
      view.trigger('keyboard', 'type', { text: '.' });
    },
    context: 'suggestWidgetVisible && textInputFocus',
  },
  {
    id: 'intellij.replaceSuggestion',
    label: 'Zastąp podpowiedzią',
    keys: [KeyCode.Tab],
    run: (view) =>
      view.trigger('keyboard', 'acceptAlternativeSelectedSuggestion', {}),
    context: 'suggestWidgetVisible && textInputFocus',
  },
];

type JavaFile = {
  path: string;
  role: 'EDITABLE' | 'READ_ONLY';
};

type Props = {
  file?: JavaFile;
  files?: readonly (JavaFile & { content: string })[];
  content?: string;
  onChange: (path: string, content: string) => void;
  /** Focuses the editor with the caret here when it opens (a newly created class). */
  caret?: { lineNumber: number; column: number };
  /**
   * The caret stands in the code as the editor opens, as in IntelliJ: who came to write (a task
   * opened in a lobby) writes at once, without a click first. Only in a file that can be written
   * in, with a mouse or a touchpad (on a phone a focused field may bring the keyboard up over the
   * task), and only while nothing else was chosen meanwhile (a click, the Tab key, a question).
   */
  focusOnOpen?: boolean;
  /**
   * A small editor to read code in (the participant preview in the task creator):
   * no "no usages" hints, a narrower gutter, no language server; its files follow
   * their text written elsewhere. Long lines stay whole and scroll sideways.
   */
  compact?: boolean;
  /**
   * The files follow their text written elsewhere: another solution of the task shows in the
   * same editor, a file imported again into the task being made shows its new code.
   */
  follow?: boolean;
  /** Without the language server (a task being made: its files come, go and change names). */
  offline?: boolean;
  /**
   * Made only once it comes near the screen, or in the page's next free moment, whichever is
   * first (a long form with the editor far down): opening the page does not wait for it.
   */
  lazy?: boolean;
  /** A row of Java's signs under the code while it is typed into (CodeKeys), for a phone. */
  keys?: boolean;
};

const statusLabels = {
  connecting: 'Łączenie z serwerem językowym Javy…',
  ready: 'Podpowiedzi i diagnostyka Javy włączone',
  unavailable: 'Podpowiedzi i błędy Javy pojawiają się podczas pisania.',
};

/**
 * An editor without a file, with all that is the same in each: its options, its keys, its layer for popups. Making
 * one is half of what opening a file costs, so one is kept ready (makeSpare).
 */
function makeBareEditor(compact: boolean) {
  // Popups live in a layer at the end of the page: the editor's cards clip overflow and
  // their transforms and filters would move fixed-position popups.
  const widgets = document.createElement('div');
  widgets.className = 'monaco-editor java-editor-widgets';
  // Each editor in an element of its own, filling the box: one being taken down later (in a
  // free moment) never shares its element with the next one.
  const host = document.createElement('div');
  host.style.width = '100%';
  host.style.height = '100%';
  const fontHere = editorFontHere();
  const view = editor.create(host, {
    model: null,
    overflowWidgetsDomNode: widgets,
    theme: 'intellij-dark',
    ...editorFontOptions,
    automaticLayout: true,
    // Popups (completion, parameter info) may extend past the card the editor sits in.
    fixedOverflowWidgets: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    // IntelliJ highlights the caret row in the gutter too.
    renderLineHighlight: 'all',
    lineNumbersMinChars: 4,
    lineDecorationsWidth: 14,
    'semanticHighlighting.enabled': true,
    bracketPairColorization: { enabled: false },
    guides: {
      indentation: true,
      bracketPairs: false,
      highlightActiveIndentation: true,
    },
    matchBrackets: 'always',
    occurrencesHighlight: 'singleFile',
    selectionHighlight: true,
    cursorBlinking: 'blink',
    cursorWidth: 2,
    folding: true,
    foldingStrategy: 'indentation',
    showFoldingControls: 'mouseover',
    // The preview only shows the code: no hints over it.
    hover: { enabled: compact ? 'off' : 'on', delay: 500 },
    parameterHints: { enabled: true, cycle: true },
    padding: { top: 8, bottom: 8 },
    wordBasedSuggestions: 'off',
    quickSuggestions: { other: 'on', comments: 'off', strings: 'off' },
    quickSuggestionsDelay: 10,
    suggestOnTriggerCharacters: true,
    acceptSuggestionOnEnter: 'on',
    tabCompletion: 'off',
    suggestSelection: 'first',
    suggestFontSize: editorFontOptions.fontSize,
    suggestLineHeight: Math.round(24 * editorScale),
    suggest: {
      showWords: false,
      showDeprecated: false,
      showStatusBar: true,
      insertMode: 'insert',
      filterGraceful: true,
      localityBonus: false,
      shareSuggestSelections: false,
      snippetsPreventQuickSuggestions: false,
      showInlineDetails: true,
      preview: false,
      selectionMode: 'always',
    },
    readOnly: true,
    domReadOnly: true,
    // Set in every editor: Monaco keeps options from earlier editors as defaults.
    inlayHints: { enabled: compact ? 'off' : 'on' },
    // Where the code has nowhere further to go, the wheel moves the page.
    scrollbar: { alwaysConsumeMouseWheel: false },
    ...(compact && {
      lineNumbersMinChars: 3,
      lineDecorationsWidth: 10,
      padding: { top: 6, bottom: 6 },
    }),
    // A phone: the room is for the code, and there is no pointer to bring the folding marks out.
    ...(narrowScreen && {
      lineNumbersMinChars: 3,
      lineDecorationsWidth: 10,
      folding: false,
    }),
  });
  const finger = letFingerScrollPage(view);
  // The phone's keyboard takes the lower half of the code away: the line being written stays in sight.
  if (window.matchMedia?.('(pointer: coarse)').matches) {
    let tall = Infinity;
    view.onDidLayoutChange(({ height }) => {
      const caret = view.getPosition();
      if (height < tall && caret && view.hasTextFocus())
        view.revealPositionInCenterIfOutsideViewport(caret);
      tall = height;
    });
  }
  const keyHints = explainTabKey(view, host, widgets);
  const leftAlt = reformatWithLeftAlt(view, host);
  // A sideways swipe over the code must not leave the page (the browser's back), wherever the
  // code ends; what Monaco did not need goes on to the page only up and down.
  const sideways = (event: WheelEvent) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) event.preventDefault();
  };
  host.addEventListener('wheel', sideways, { passive: false });
  const closeFindShortcut = view.addAction({
    id: 'codelobby.closeFindWithSearchShortcut',
    label: 'Zamknij wyszukiwanie',
    keybindings: [KeyMod.CtrlCmd | KeyCode.KeyF],
    precondition: 'findWidgetVisible',
    run: (activeEditor) =>
      activeEditor.trigger('keyboard', 'closeFindWidget', null),
  });
  const shortcuts = intellijKeys.map(({ id, label, keys, run, context }) =>
    view.addAction({
      id,
      label,
      keybindings: keys,
      run,
      precondition: [
        'intellij.parameterInfo',
        'intellij.replaceSuggestion',
        'intellij.declaration',
      ].includes(id)
        ? undefined
        : '!editorReadonly',
      keybindingContext: context ?? 'editorTextFocus',
    }),
  );
  return {
    compact,
    view,
    host,
    widgets,
    fontHere,
    /** What listens to the person: at once as the editor goes. */
    letGo() {
      finger.dispose();
      keyHints.dispose();
      leftAlt.dispose();
    },
    /** The rest, which is slow: in a free moment. */
    takeDown() {
      // Each key given back makes Monaco put the whole list of keys together anew: not in the click that
      // leaves the page. They only work in this editor, which is out of the page already.
      for (const shortcut of shortcuts) shortcut.dispose();
      closeFindShortcut.dispose();
      view.dispose();
    },
  };
}

type BareEditor = ReturnType<typeof makeBareEditor>;

/** One editor made ahead, never used before: a used one is taken down, so nothing of a file goes on to the next. */
let spare: BareEditor | undefined;
/** Where one after another will be opened, there is always one ready; elsewhere only the one asked for. */
let keepsSpare = false;

/** Makes the next editor, in a free moment of the page. */
function makeSpare() {
  spare ??= makeBareEditor(false);
}

function takeSpare(compact: boolean) {
  if (!spare || spare.compact !== compact) return undefined;
  const taken = spare;
  spare = undefined;
  // For the one opened after this, once this one has long been looked at.
  if (keepsSpare) whenSettled(makeSpare, 1500, 4000);
  return taken;
}

export function JavaEditor({
  file,
  files,
  content,
  onChange,
  caret,
  focusOnOpen = false,
  compact = false,
  follow = false,
  offline = false,
  lazy = false,
  keys = false,
}: Props) {
  const workspaceId = useId();
  const [wanted, setWanted] = useState(!lazy);
  useEffect(() => {
    const box = container.current;
    if (wanted || !box) return;
    const want = () => setWanted(true);
    const later = whenIdle(want, 1500);
    if (typeof IntersectionObserver === 'undefined') return later;
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) want();
      },
      { rootMargin: '400px 0px' },
    );
    near.observe(box);
    return () => {
      later();
      near.disconnect();
    };
  }, [wanted]);
  /**
   * A lazy editor gets its file in a moment of its own, after the one that made it: made and filled
   * at once, it held the page for over half a second on a slow computer.
   */
  const [filled, setFilled] = useState(!lazy);
  useEffect(() => {
    if (!wanted || filled) return;
    return whenIdle(() => setFilled(true), 600);
  }, [wanted, filled]);
  const activePath = file?.path;
  const standalonePath = files ? undefined : activePath;
  const activeRole = file?.role;
  const getStandaloneFile = useEffectEvent(() =>
    file ? [{ ...file, content: content ?? '' }] : [],
  );
  // The editor is built again only when files come or go, not when their text changes.
  const structure = files
    ?.map(({ path, role }) => path + '\n' + role)
    .join('\n\n');
  const getFiles = useEffectEvent(() => files ?? getStandaloneFile());
  const reportChange = useEffectEvent(onChange);
  const getCaret = useEffectEvent(() => caret);
  const wantsFocus = useEffectEvent(() => focusOnOpen);
  /** The editor the caret was put into as it opened (focusOnOpen): once, not at every file. */
  const focusedOnOpen = useRef<editor.IStandaloneCodeEditor>(undefined);
  const applyingExternalContent = useRef(false);
  /** The caret and the scroll of an editor made anew under the person's hands (a file renamed). */
  const underHands = useRef<{
    code: string;
    state: editor.ICodeEditorViewState | null;
  }>(undefined);
  const container = useRef<HTMLDivElement>(null);
  const workspace = useRef<{
    view: editor.IStandaloneCodeEditor;
    models: Map<string, editor.ITextModel>;
    recolour: () => void;
    check: (model: editor.ITextModel) => void;
  } | null>(null);
  const viewStates = useRef(new Map<string, editor.ICodeEditorViewState>());
  const remoteCompletion = useRef<RemoteCompletion | undefined>(undefined);
  const [status, setStatus] = useState<keyof typeof statusLabels>('connecting');

  useEffect(() => {
    if (!container.current || !wanted) return;
    const models = new Map<string, editor.ITextModel>();
    const states = viewStates.current;
    const present = getFiles();
    // Made anew with other files: those that stayed open where they were left.
    for (const path of states.keys())
      if (!present.some((file) => '/' + file.path === path))
        states.delete(path);
    const subscriptions = present.map(({ path, role, content }) => {
      const model = editor.createModel(
        content,
        'java',
        Uri.from({
          // For files Monaco keeps what can be undone, also while the editor is made anew because
          // another file came, went or changed its name.
          scheme: 'file',
          authority: workspaceId,
          path: '/' + path,
        }),
      );
      // Brackets keep the text color, as in IntelliJ (no rainbow brackets).
      model.updateOptions({
        bracketColorizationOptions: {
          enabled: false,
          independentColorPoolPerBracketType: false,
        },
      });
      models.set(path, model);
      return model.onDidChangeContent(() => {
        if (role === 'EDITABLE' && !applyingExternalContent.current)
          reportChange(path, model.getValue());
      });
    });
    const bare = takeSpare(compact) ?? makeBareEditor(compact);
    const { view } = bare;
    document.body.append(bare.widgets);
    container.current.append(bare.host);
    // Made while out of the page, it has no size yet.
    view.layout();
    const intelligence = registerJavaIntelligence(
      () => [...models.values()],
      () => remoteCompletion.current,
    );
    workspace.current = {
      view,
      models,
      recolour: intelligence.recolour,
      check: intelligence.check,
    };
    // Monaco colours a file by meaning (a declared method blue…) only while an editor
    // shows it, and late. In a compact editor every file is held by an unseen editor, so
    // all are coloured from the start and opening another shows it coloured at once.
    const keepers = compact
      ? [...models.values()].map((model) =>
          editor.create(document.createElement('div'), {
            model,
            // The same font as every editor: no second measuring for editors nobody sees.
            ...editorFontOptions,
            readOnly: true,
            domReadOnly: true,
            minimap: { enabled: false },
            'semanticHighlighting.enabled': true,
          }),
        )
      : [];
    // Monaco measures characters once; measured with a stand-in font, they are measured again
    // when JetBrains Mono has come. Not when it was here from the start: measuring again lays
    // every editor on the page out anew.
    remeasureWhenFontComes(bare.fontHere, () => editor.remeasureFonts());
    // The authoring form can change a file's path while it is being typed.
    // Connect JDT LS to stable project files in a workspace.
    let disconnect: (() => void) | undefined;
    const startLanguageServer = window.setTimeout(() => {
      disconnect = connectJavaLanguageServer(
        models,
        setStatus,
        structure !== undefined && !compact && !offline,
        (remote) => {
          remoteCompletion.current = remote;
          intelligence.refresh();
        },
      );
    }, 0);
    return () => {
      // Made anew with the caret still in it (its files changed): the next one takes the caret.
      if (focusedOnOpen.current === view && view.hasTextFocus())
        focusedOnOpen.current = undefined;
      const shown = view.getModel();
      const state = view.saveViewState();
      underHands.current =
        view.hasTextFocus() && shown
          ? { code: shown.getValue(), state }
          : undefined;
      if (shown && state) states.set(shown.uri.path, state);
      window.clearTimeout(startLanguageServer);
      disconnect?.();
      remoteCompletion.current = undefined;
      intelligence.dispose();
      bare.letGo();
      workspace.current = null;
      bare.widgets.remove();
      for (const subscription of subscriptions) subscription.dispose();
      // The files go at once (a new editor may take the same names right away); taking the
      // editor itself down is slow (about a tenth of a second), so it is done once the person
      // is still and the page free, not in the frames that show what comes next (a step, a
      // file, another page).
      for (const keeper of keepers) keeper.setModel(null);
      view.setModel(null);
      for (const model of models.values()) model.dispose();
      bare.host.remove();
      whenSettled(() => {
        for (const keeper of keepers) keeper.dispose();
        bare.takeDown();
      }, 500);
    };
  }, [compact, offline, structure, standalonePath, workspaceId, wanted]);

  useEffect(() => {
    if (!workspace.current || !filled) return;
    const { view, models } = workspace.current;
    const previous = view.getModel();
    const state = view.saveViewState();
    if (previous && state) viewStates.current.set(previous.uri.path, state);
    const model = (activePath && models.get(activePath)) || null;
    view.setModel(model);
    const before = underHands.current;
    underHands.current = undefined;
    if (!model) return;
    // Coloured by meaning at once, not after Monaco's pause.
    workspace.current.recolour();
    if (previous) workspace.current.check(model);
    const saved = viewStates.current.get(model.uri.path);
    if (saved) view.restoreViewState(saved);
    const readOnly = activeRole === 'READ_ONLY';
    view.updateOptions({
      readOnly,
      domReadOnly: readOnly,
      // The Tab key writes in the code: how to leave it is said with the file's name.
      ariaLabel: `${activePath}. ${tabKeyHint}`,
    });
    const start = getCaret();
    if (start && !saved) {
      view.setPosition(start);
      view.focus();
    } else if (before && before.code === model.getValue()) {
      // Clicked into, the code took the focus from the field with the file's name, and the new
      // name made the editor anew: the click counts all the same.
      view.restoreViewState(before.state);
      view.focus();
    }
    if (wantsFocus() && !readOnly && !focusedOnOpen.current) {
      focusedOnOpen.current = view;
      const on = document.activeElement;
      // A page change leaves the focus on the page itself: nothing was chosen yet.
      const nothingChosen = !on || on === document.body || on.id === 'main';
      if (
        nothingChosen &&
        !document.querySelector('dialog[open]') &&
        window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
      ) {
        // The description stands above the code in a low window: the page stays at its start. (The
        // page scrolls smoothly by itself, so the way to the caret would only begin here.)
        const top = window.scrollY;
        const page = document.documentElement.style;
        const { scrollBehavior } = page;
        page.scrollBehavior = 'auto';
        view.focus();
        page.scrollBehavior = scrollBehavior;
        if (window.scrollY !== top)
          window.scrollTo({ top, behavior: 'instant' });
      }
    }
    // While a page change holds its picture the browser runs no frames, so Monaco would draw the
    // code only in the first frames of the motion, and hold them. Drawn now, it is there already.
    if (document.documentElement.classList.contains('page-transition'))
      view.render(true);
    // Run again once a lazy editor is made: the file is put in it then.
  }, [activePath, activeRole, structure, wanted, filled]);

  /** When a file's whole text was last put in from outside (another solution stepped to). */
  const lastReplaced = useRef(-Infinity);
  // Files written elsewhere too (a preview, a solution, a task being made): it follows their text.
  // With the page's own change, not after it: a key pressed in between would find the text of the
  // one before put back, with the caret at the start of the file.
  useLayoutEffect(() => {
    if (!(compact || follow) || !files) return;
    let replaced = false;
    for (const { path, content: text } of files) {
      const model = workspace.current?.models.get(path);
      if (
        model &&
        model.getValue(editor.EndOfLinePreference.LF) !==
          text.replace(/\r\n/g, '\n')
      ) {
        applyingExternalContent.current = true;
        try {
          model.setValue(text);
          replaced = true;
        } finally {
          applyingExternalContent.current = false;
        }
      }
    }
    // Another solution of the task: coloured by meaning as it comes in, not a moment after
    // (Monaco drops those colours with the old text and asks again only after a pause). Not for
    // the ones only passed by someone stepping fast: Monaco's pause skips those, as before.
    if (replaced && follow && !compact) {
      const now = performance.now();
      if (now - lastReplaced.current > hurryMs) workspace.current?.recolour();
      lastReplaced.current = now;
    }
  }, [compact, follow, files]);

  useLayoutEffect(() => {
    if (!standalonePath || content === undefined) return;
    const model = workspace.current?.models.get(standalonePath);
    if (
      model &&
      model.getValue(editor.EndOfLinePreference.LF) !==
        content.replace(/\r\n/g, '\n')
    ) {
      applyingExternalContent.current = true;
      try {
        model.setValue(content);
      } finally {
        applyingExternalContent.current = false;
      }
    }
  }, [content, standalonePath]);

  return (
    <>
      <div className="workspace-editor" ref={container} translate="no" />
      {keys && (
        <CodeKeys
          type={(text) =>
            workspace.current?.view.trigger('keyboard', 'type', { text })
          }
          command={(id) => workspace.current?.view.trigger('keyboard', id, {})}
        />
      )}
      {files && !offline && (
        <p className="sr-only" role="status">
          {statusLabels[status]}
        </p>
      )}
    </>
  );
}
