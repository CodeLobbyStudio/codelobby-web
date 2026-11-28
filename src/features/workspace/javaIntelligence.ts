import {
  editor,
  Emitter,
  languages,
  MarkerSeverity,
  type CancellationToken,
  type IDisposable,
  type Position,
} from 'monaco-editor/editor/editor.api.js';
import type { FileModel } from './java/analyzer';
import {
  analysis,
  complete,
  paramText,
  signatureAt,
  type Completion,
  type CompletionResult,
} from './java/complete';
import { parameterHints, usageHints } from './java/hints';
import { diagnose } from './java/diagnostics';
import { missingImports } from './java/imports';
import { declarationAt, hoverAt, usesAt } from './java/navigation';
import {
  encodeSemanticTokens,
  semanticTokens,
  tokenModifiers,
  tokenTypes,
} from './java/semantic';
import { warmParts } from './javaEditorAhead';
import { warmSources } from './java/warmSources';
import { whenIdle } from './whenIdle';

// In the page's free moments, before anybody opens a file (warmJavaEditor).
warmParts.push(
  ...warmSources.flatMap((source) => [
    () => void semanticTokens(source),
    () => {
      parameterHints(source);
      usageHints(source);
    },
    () => void diagnose(source),
  ]),
);

/**
 * The editor's own Java support, working without a language server: IntelliJ-style
 * completion, parameter info and semantic highlighting. When JDT LS is connected it adds
 * what this engine does not know (classes outside its JDK model, members of unknown types).
 */

export type RemoteCompletion = (
  model: editor.ITextModel,
  position: Position,
  context: languages.CompletionContext,
  token: CancellationToken,
) => Promise<languages.CompletionItem[] | undefined>;

const kinds = languages.CompletionItemKind;

/**
 * Monaco kinds pick the IntelliJ icon (see workspace.css). Members declared in the
 * qualifier's own class are bold in IntelliJ: they use Method/Field/Constant, inherited
 * ones Function/Value/Operator, which look the same apart from the weight.
 */
function monacoKind(item: Completion): languages.CompletionItemKind {
  switch (item.kind) {
    case 'keyword':
      return kinds.Keyword;
    case 'class':
      return kinds.Class;
    case 'abstractClass':
      return kinds.Struct;
    case 'interface':
      return kinds.Interface;
    case 'enum':
      return kinds.Enum;
    case 'record':
      return kinds.Reference;
    case 'annotation':
      return kinds.Event;
    case 'method':
      return item.bold ? kinds.Method : kinds.Function;
    case 'constructor':
    case 'override':
    case 'implement':
      return kinds.Constructor;
    case 'field':
      return item.bold ? kinds.Field : kinds.Value;
    case 'constant':
      return item.bold ? kinds.Constant : kinds.Operator;
    case 'enumMember':
      return kinds.EnumMember;
    case 'variable':
      return kinds.Variable;
    case 'parameter':
      return kinds.Property;
    case 'typeParameter':
      return kinds.TypeParameter;
    case 'package':
      return kinds.Module;
    case 'template':
      return kinds.Snippet;
    case 'postfix':
      return kinds.Unit;
    case 'name':
      return kinds.Text;
  }
}

function toMonaco(
  model: editor.ITextModel,
  position: Position,
  result: CompletionResult,
): languages.CompletionItem[] {
  const source = model.getValue();
  const offset = model.getOffsetAt(position);
  const replaceEnd = model.getPositionAt(result.wordEnd);
  const suggestions: languages.CompletionItem[] = [];
  // The engine has ranked the items as IntelliJ does. Each item's filter text is exactly the
  // typed word, so Monaco scores them all the same and keeps this order (sortText); the
  // provider is asked again after every keystroke.
  result.items.forEach((item, index) => {
    const from = item.from ?? result.prefixStart;
    const start = model.getPositionAt(from);
    if (start.lineNumber !== position.lineNumber || from > offset) return;
    const insert = {
      startLineNumber: start.lineNumber,
      startColumn: start.column,
      endLineNumber: position.lineNumber,
      endColumn: position.column,
    };
    const replace = {
      ...insert,
      endColumn:
        replaceEnd.lineNumber === position.lineNumber
          ? replaceEnd.column
          : position.column,
    };
    suggestions.push({
      label: { label: item.label, detail: item.tail, description: item.type },
      kind: monacoKind(item),
      insertText: item.insert,
      insertTextRules: item.snippet
        ? languages.CompletionItemInsertTextRule.InsertAsSnippet
        : undefined,
      range: { insert, replace },
      filterText: source.slice(from, offset),
      sortText: String(index).padStart(5, '0'),
      detail:
        item.kind === 'template' || item.kind === 'postfix'
          ? item.type
          : undefined,
      documentation: item.documentation
        ? {
            value:
              '```java\n' +
              item.documentation.replace(/\$\{\d+:?([^}]*)\}|\$\d/g, '$1') +
              '\n```',
          }
        : undefined,
      additionalTextEdits: item.edits?.map(({ from: editFrom, to, text }) => {
        const a = model.getPositionAt(editFrom);
        const b = model.getPositionAt(to);
        return {
          range: {
            startLineNumber: a.lineNumber,
            startColumn: a.column,
            endLineNumber: b.lineNumber,
            endColumn: b.column,
          },
          text,
        };
      }),
      command: item.parameterHints
        ? { id: 'editor.action.triggerParameterHints', title: '' }
        : undefined,
    });
  });
  return suggestions;
}

function labelName(item: languages.CompletionItem) {
  return typeof item.label === 'string' ? item.label : item.label.label;
}

/** Adds the language server's items the engine does not offer itself. */
function mergeRemote(
  result: CompletionResult,
  local: languages.CompletionItem[],
  remote: languages.CompletionItem[],
  word: string,
) {
  if (!result.understood) return remote;
  const names = new Set(local.map(labelName));
  const typeKinds = new Set<number>([
    kinds.Class,
    kinds.Interface,
    kinds.Enum,
    kinds.Struct,
  ]);
  const extra = remote.filter((item) => {
    if (names.has(labelName(item))) return false;
    if (result.context === 'member')
      return (
        item.kind === kinds.Method ||
        item.kind === kinds.Field ||
        item.kind === kinds.Constant
      );
    return typeKinds.has(item.kind);
  });
  return [
    ...local,
    // After the engine's own items, in the same Monaco score (see toMonaco).
    ...extra.map((item, index) => ({
      ...item,
      filterText: word,
      sortText: '9' + String(index).padStart(5, '0'),
    })),
  ];
}

/** Texts put into a file closer together than this come from someone stepping through them fast. */
export const hurryMs = 400;

/** Whether the code at the cursor may need the language server's help. */
function wantsRemote(result: CompletionResult) {
  if (!result.understood) return true;
  if (result.context === 'member') return true;
  return (
    ['statement', 'expression', 'classBody', 'type', 'new'].includes(
      result.context,
    ) && /^[A-Z]/.test(result.prefix)
  );
}

export function registerJavaIntelligence(
  models: () => editor.ITextModel[],
  remote: () => RemoteCompletion | undefined,
): IDisposable & {
  refresh(): void;
  recolour(): void;
  /** Its errors anew: another file may have changed since it was last looked at. */
  check(model: editor.ITextModel): void;
} {
  const owns = (model: editor.ITextModel) => models().includes(model);
  // Monaco colours a file by meaning only after a pause (0.3–2 s) once an editor
  // shows it; a change of this provider makes it colour the shown file at once.
  const semanticChange = new Emitter<void>();
  // The other files are asked for at every key: each is read anew only once it has changed.
  const read = new WeakMap<
    editor.ITextModel,
    { version: number; file: FileModel }
  >();
  const fileOf = (model: editor.ITextModel) => {
    const version = model.getVersionId();
    const known = read.get(model);
    if (known?.version === version) return known.file;
    const file = analysis(model.getValue());
    read.set(model, { version, file });
    return file;
  };
  const project = (model: editor.ITextModel): FileModel[] =>
    models()
      .filter((other) => other !== model && !other.isDisposed())
      .map(fileOf);
  const legend = {
    tokenTypes: [...tokenTypes],
    tokenModifiers: [...tokenModifiers],
  };
  // Classes used without an import are marked like IntelliJ's unresolved symbols
  // (JDT LS reports them itself when it is connected).
  // Errors as IntelliJ shows them while typing (JDT LS reports its own when connected):
  // syntax and type errors underlined, unresolved symbols in red.
  const decorations = new Map<editor.ITextModel, string[]>();
  const markImports = (model: editor.ITextModel) => {
    if (model.isDisposed()) return;
    const found = remote()
      ? []
      : diagnose(
          model.getValue(),
          project(model),
          model.uri.path.split('/').at(-1),
        );
    const range = (from: number, to: number) => {
      const a = model.getPositionAt(from);
      const b = model.getPositionAt(to);
      return {
        startLineNumber: a.lineNumber,
        startColumn: a.column,
        endLineNumber: b.lineNumber,
        endColumn: b.column,
      };
    };
    editor.setModelMarkers(
      model,
      'java-local',
      found
        .filter(({ style, from, to }) => style === 'squiggle' && from < to)
        .map(({ from, to, message }) => ({
          ...range(from, to),
          severity: MarkerSeverity.Error,
          message,
          source: 'Java',
        })),
    );
    decorations.set(
      model,
      model.deltaDecorations(
        decorations.get(model) ?? [],
        found
          .filter(
            ({ style, from, to }) => style === 'unresolved' || from === to,
          )
          .map(({ from, to, message, style }) => ({
            range: range(from, to),
            options:
              style === 'unresolved'
                ? {
                    inlineClassName: 'java-unresolved',
                    hoverMessage: { value: message },
                    overviewRuler: {
                      color: '#F75464',
                      position: editor.OverviewRulerLane.Right,
                    },
                    stickiness:
                      editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
                  }
                : {
                    // A missing token ("';' expected"): IntelliJ draws the wave just after the code.
                    showIfCollapsed: true,
                    after: {
                      content: '\u00a0',
                      inlineClassName: 'java-missing-token',
                    },
                    hoverMessage: { value: message },
                    overviewRuler: {
                      color: '#F75464',
                      position: editor.OverviewRulerLane.Right,
                    },
                    stickiness:
                      editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
                  },
          })),
      ),
    );
  };
  const timers = new Map<editor.ITextModel, number>();
  /** When a whole text was last put into a file from outside. */
  let replaced = -Infinity;
  // The errors are looked for in the page's next free moment, once a page change is over: in the one that
  // makes the editor this work (reading the JDK's classes the first time) only held the page.
  const waits: (() => void)[] = [];
  const later = typeof window.requestIdleCallback === 'function';
  const watchers = models().map((model) => {
    if (later) waits.push(whenIdle(() => markImports(model), 600));
    else markImports(model);
    return model.onDidChangeContent((change) => {
      window.clearTimeout(timers.get(model));
      // The pause is for typing. A whole text put in from outside (isFlush: another solution
      // stepped to) is checked in the next task, so its marks are there as it comes into sight;
      // unless the texts come one upon another (someone steps through them fast): those passed
      // are not checked at all, as before.
      const now = performance.now();
      const atOnce = change.isFlush && now - replaced > hurryMs;
      if (change.isFlush) replaced = now;
      timers.set(
        model,
        window.setTimeout(() => markImports(model), atOnce ? 0 : 350),
      );
    });
  });
  const disposables = [
    ...watchers,
    {
      dispose() {
        for (const cancel of waits) cancel();
        for (const timer of timers.values()) window.clearTimeout(timer);
        for (const model of models())
          if (!model.isDisposed()) {
            editor.setModelMarkers(model, 'java-local', []);
            model.deltaDecorations(decorations.get(model) ?? [], []);
          }
      },
    },
    languages.registerCodeActionProvider(
      'java',
      {
        provideCodeActions(model, range) {
          if (!owns(model)) return undefined;
          const from = model.getOffsetAt({
            lineNumber: range.startLineNumber,
            column: 1,
          });
          const to = model.getOffsetAt({
            lineNumber: range.endLineNumber,
            column: model.getLineMaxColumn(range.endLineNumber),
          });
          const seen = new Set<string>();
          const actions = missingImports(model.getValue(), project(model))
            .filter(
              ({ start, end, qualified }) =>
                start <= to &&
                end >= from &&
                !seen.has(qualified) &&
                seen.add(qualified),
            )
            .map(({ qualified, edit }) => {
              const a = model.getPositionAt(edit.from);
              const b = model.getPositionAt(edit.to);
              return {
                title: `Importuj klasę ${qualified}`,
                kind: 'quickfix',
                isPreferred: true,
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: {
                        range: {
                          startLineNumber: a.lineNumber,
                          startColumn: a.column,
                          endLineNumber: b.lineNumber,
                          endColumn: b.column,
                        },
                        text: edit.text,
                      },
                    },
                  ],
                },
              };
            });
          return { actions, dispose() {} };
        },
      },
      { providedCodeActionKinds: ['quickfix'] },
    ),
    languages.registerCompletionItemProvider('java', {
      triggerCharacters: ['.', '@', ':'],
      async provideCompletionItems(model, position, context, token) {
        if (!owns(model) || token.isCancellationRequested) return undefined;
        const source = model.getValue();
        const offset = model.getOffsetAt(position);
        if (
          context.triggerCharacter === ':' &&
          source.slice(offset - 2, offset) !== '::'
        )
          return undefined;
        const result = complete(source, offset, project(model));
        const local = toMonaco(model, position, result);
        const server = remote();
        if (server && wantsRemote(result)) {
          const version = model.getVersionId();
          const items = await server(model, position, context, token).catch(
            () => undefined,
          );
          if (
            token.isCancellationRequested ||
            model.isDisposed() ||
            version !== model.getVersionId()
          )
            return undefined;
          if (items?.length)
            return {
              suggestions: mergeRemote(result, local, items, result.prefix),
              incomplete: true,
            };
        }
        return { suggestions: local, incomplete: true };
      },
    }),
    languages.registerSignatureHelpProvider('java', {
      signatureHelpTriggerCharacters: ['(', ','],
      signatureHelpRetriggerCharacters: [')'],
      provideSignatureHelp(model, position) {
        if (!owns(model)) return undefined;
        const source = model.getValue();
        const help = signatureAt(
          source,
          model.getOffsetAt(position),
          project(model),
        );
        if (!help?.signatures.length) return undefined;
        return {
          value: {
            activeSignature: help.active,
            activeParameter: help.argIndex,
            signatures: help.signatures.map(({ label, params }) => {
              const open = label.indexOf('(');
              let cursor = open + 1;
              const parameters = params.map((param) => {
                const startAt = cursor;
                const end = startAt + paramText(param).length;
                cursor = end + 2;
                return { label: [startAt, end] as [number, number] };
              });
              const last = params.at(-1);
              return {
                label,
                parameters,
                activeParameter: last?.varargs
                  ? Math.min(help.argIndex, params.length - 1)
                  : help.argIndex,
              };
            }),
          },
          dispose() {},
        };
      },
    }),
    languages.registerDocumentSemanticTokensProvider('java', {
      onDidChange: semanticChange.event,
      getLegend: () => legend,
      provideDocumentSemanticTokens(model) {
        if (!owns(model)) return null;
        const source = model.getValue();
        return {
          data: encodeSemanticTokens(
            source,
            semanticTokens(source, project(model)),
          ),
        };
      },
      releaseDocumentSemanticTokens() {},
    }),
    languages.registerInlayHintsProvider('java', {
      provideInlayHints(model, range) {
        if (!owns(model)) return undefined;
        const source = model.getValue();
        const from = model.getOffsetAt({
          lineNumber: range.startLineNumber,
          column: range.startColumn,
        });
        const to = model.getOffsetAt({
          lineNumber: range.endLineNumber,
          column: range.endColumn,
        });
        const hints = parameterHints(source, project(model))
          .filter(({ offset }) => offset >= from && offset <= to)
          .map(({ offset, name }) => ({
            position: model.getPositionAt(offset),
            label: `${name}:`,
            kind: languages.InlayHintKind.Parameter,
            paddingRight: true,
          }));
        const usages = usageHints(source, project(model))
          .filter(({ offset }) => offset >= from && offset <= to)
          .map(({ offset, name }) => ({
            position: model.getPositionAt(offset),
            label: name,
            kind: languages.InlayHintKind.Type,
            paddingLeft: true,
          }));
        return { hints: [...hints, ...usages], dispose() {} };
      },
    }),
    languages.registerHoverProvider('java', {
      provideHover(model, position) {
        // JDT LS answers hovers itself when it is connected.
        if (!owns(model) || remote()) return undefined;
        const text = hoverAt(
          model.getValue(),
          model.getOffsetAt(position),
          project(model),
        );
        if (!text) return undefined;
        const word = model.getWordAtPosition(position);
        return {
          range: word
            ? {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: word.startColumn,
                endColumn: word.endColumn,
              }
            : undefined,
          contents: [{ value: '```java\n' + text + '\n```' }],
        };
      },
    }),
    languages.registerDocumentHighlightProvider('java', {
      provideDocumentHighlights(model, position) {
        if (!owns(model)) return undefined;
        const uses = usesAt(
          model.getValue(),
          model.getOffsetAt(position),
          project(model),
        );
        // Not a name: a mark of no width, or Monaco would mark the same word everywhere by itself.
        if (uses && !uses.length)
          return [
            {
              range: {
                startLineNumber: position.lineNumber,
                startColumn: position.column,
                endLineNumber: position.lineNumber,
                endColumn: position.column,
              },
            },
          ];
        return uses?.map(({ start, end, write }) => {
          const from = model.getPositionAt(start);
          const to = model.getPositionAt(end);
          return {
            range: {
              startLineNumber: from.lineNumber,
              startColumn: from.column,
              endLineNumber: to.lineNumber,
              endColumn: to.column,
            },
            kind: write
              ? languages.DocumentHighlightKind.Write
              : languages.DocumentHighlightKind.Read,
          };
        });
      },
    }),
    languages.registerDefinitionProvider('java', {
      provideDefinition(model, position) {
        if (!owns(model)) return undefined;
        const found = declarationAt(
          model.getValue(),
          model.getOffsetAt(position),
          project(model),
        );
        if (!found) return undefined;
        const start = model.getPositionAt(found.start);
        const end = model.getPositionAt(found.end);
        return {
          uri: model.uri,
          range: {
            startLineNumber: start.lineNumber,
            startColumn: start.column,
            endLineNumber: end.lineNumber,
            endColumn: end.column,
          },
        };
      },
    }),
  ];
  return {
    dispose: () => {
      disposables.forEach((disposable) => disposable.dispose());
      semanticChange.dispose();
      // Monaco remembers who gave the hints of its last fifty files: without this the whole editor
      // (its files, its page) would stay in memory behind them.
      models = () => [];
      remote = () => undefined;
      decorations.clear();
    },
    /** Re-checks imports, e.g. after the language server connects or disconnects. */
    refresh: () => models().forEach(markImports),
    /** Colours the file an editor has just opened by meaning now, not after a pause. */
    recolour: () => semanticChange.fire(),
    check: markImports,
  };
}
