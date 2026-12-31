import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode, RefObject } from 'react';
import { Icon } from '../../shared/components/Icon';
import {
  continueList,
  toggleInlineCode,
  toggleList,
  withoutBullet,
} from './inlineCode';
import { MethodSignature } from '../workspace/MethodSignature';
import { TypeText } from '../workspace/ItemTable';
import { JavaValue } from '../workspace/JavaValue';
import type { TaskFile } from './lobbyApi';
import { ParticipantPreview } from './ParticipantPreview';
import { SegmentedChoice } from './ChoiceTrack';
import {
  canAnimate,
  enterTiming,
  measureFlow,
  measureFrames,
  playFlow,
  stopFrames,
  unfoldKeyframes,
  type FlowTops,
  type FrameHeights,
} from './flowMotion';
import { ListMotion } from './ListMotion';
import {
  isExampleFilled,
  splitConstraint,
  type Constraint,
  type Example,
  type ExampleGap,
} from './taskExamples';
import { useRemovableItems } from './useRemovableItems';
import {
  joinExampleInput,
  maxTaskDescriptionLength,
  splitExampleInput,
  taskDescriptionFields,
  type TaskDescriptionSections,
  type TaskParameter,
} from '../workspace/formatTaskDescription';

type Props = {
  title: string;
  description: string;
  overview: string;
  sections: TaskDescriptionSections;
  onTitle: (value: string) => void;
  onOverview: (value: string) => void;
  onSections: (patch: Partial<TaskDescriptionSections>) => void;
  /** What fills the method's parts from the code, while it has no method yet. */
  codeHint: string;
  /** The tests call a whole class of this name: there is no one method to describe. */
  wholeClass?: string;
  /** The section has an error to fix: show the fields, not the preview. */
  editRequired?: boolean;
  /** The project's files: the preview shows the participant's editor beside the task. */
  files?: readonly TaskFile[];
  /** What a field lacks, said under it. */
  errors?: { title?: string; overview?: string; example?: ExampleGap };
  /** The preview was asked for: what the fields lack is no longer said. */
  onPreview?: () => void;
  /** How long the session lasts: the clock over the preview. */
  minutes?: number;
  /** Opens the place where the files are written (typing in the preview's code points there). */
  onEditFiles?: () => void;
};

/** The participant's method as the code declares it, and what the author writes about it. */
type MethodProps = {
  methodName: string;
  returnType: string;
  output: string;
  outputPlaceholder: string;
  notes: string;
  notesPlaceholder: string;
  parameters: TaskParameter[];
  /** What fills the parts from the code, while it has no method yet. */
  codeHint: string;
  wholeClass?: string;
  onOutput: (value: string) => void;
  onNotes: (value: string) => void;
  onParameters: (parameters: TaskParameter[]) => void;
};

type View = 'edit' | 'preview';

/** The browser makes a field as tall as its text by itself (create-wizard.css). */
const fieldsGrow =
  typeof CSS === 'undefined' ||
  !CSS.supports ||
  CSS.supports('field-sizing', 'content');

/** Where it does not (Safari before 26, Firefox): the one-line fields grow from here. */
function growFields(view: HTMLElement | null) {
  const fields = [
    ...(view?.querySelectorAll<HTMLTextAreaElement>('textarea[rows="1"]') ??
      []),
  ].filter((field) => field.offsetParent);
  // All folded for a moment, the page is shorter: scrolled near its end, it would be pulled up.
  const top = window.scrollY;
  for (const field of fields) field.style.height = 'auto';
  const heights = fields.map(
    (field) => field.scrollHeight + field.offsetHeight - field.clientHeight,
  );
  fields.forEach((field, index) => {
    field.style.height = `${heights[index]}px`;
  });
  if (window.scrollY !== top) window.scrollTo({ top, behavior: 'instant' });
}

const viewOptions: readonly { value: View; label: string }[] = [
  { value: 'edit', label: 'Edycja' },
  { value: 'preview', label: 'Podgląd uczestnika' },
];

/** A view leaving: its animation, held to its end until the other view is shown. */
type Leaving = { animations: Animation[]; timer: number };

/** The view coming in after it. */
type Entering = {
  animations: Animation[];
  /** -1 when everything goes left (to the preview), 1 when it goes right. */
  side: number;
  /** Where things were before, and how tall the frames around. */
  tops: FlowTops | null;
  frames: FrameHeights;
};

/** Leaving a view: a little quicker than coming in, easing in and out. */
const leaveTiming = {
  duration: 130,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

/**
 * The text with its code spans (`like this`, within one line, as the
 * participant view reads them) marked, for the layer behind a field. A final
 * line break gets a character after it, so the layer keeps its height.
 */
function markedCode(text: string) {
  const parts = text.split(/(`[^`\r\n]+`)/g).map((part, index) =>
    index % 2 ? (
      <mark className="create-code-mark" key={index}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
  return text.endsWith('\n') ? [...parts, ' '] : parts;
}

/** Marking code in a field: the button and Ctrl+E, the caret kept on the same text after. */
function useCodeMarking(
  value: string,
  onChange: (value: string) => void,
  enabled: boolean,
) {
  const field = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const nextSelection = useRef<[number, number] | null>(null);

  // After marking code, keep the caret on the same text in the new value.
  useLayoutEffect(() => {
    const element = field.current;
    const selection = nextSelection.current;
    if (!element || !selection) return;
    nextSelection.current = null;
    element.focus();
    element.setSelectionRange(...selection);
  }, [value]);

  function apply(edit: typeof toggleInlineCode) {
    const element = field.current;
    if (!element) return;
    const { value, start, end } = edit(
      element.value,
      element.selectionStart,
      element.selectionEnd,
    );
    const before = element.value;
    element.focus();
    if (value === before) {
      element.setSelectionRange(start, end);
      return;
    }
    // Only the part that changes is typed in, as if by the author: Ctrl+Z takes it back.
    let from = 0;
    while (from < value.length && value[from] === before[from]) from++;
    let same = 0;
    while (
      same < Math.min(value.length, before.length) - from &&
      value[value.length - 1 - same] === before[before.length - 1 - same]
    )
      same++;
    const insert = value.slice(from, value.length - same);
    nextSelection.current = [start, end];
    element.setSelectionRange(from, before.length - same);
    if (document.execCommand?.(insert ? 'insertText' : 'delete', false, insert))
      return;
    onChange(value);
  }
  const markAsCode = () => apply(toggleInlineCode);
  const markAsList = () => apply(toggleList);

  /** Enter in a list starts its next item; the browser's own insertion keeps Ctrl+Z working. */
  function continueInList(event: KeyboardEvent<HTMLTextAreaElement>) {
    const element = event.currentTarget;
    const caret = element.selectionStart;
    if (caret !== element.selectionEnd || event.nativeEvent.isComposing) return;
    const next = continueList(element.value, caret);
    if (!next) return;
    event.preventDefault();
    element.setSelectionRange(next.from, caret);
    if (
      document.execCommand?.(
        next.insert ? 'insertText' : 'delete',
        false,
        next.insert,
      )
    )
      return;
    const at = next.from + next.insert.length;
    nextSelection.current = [at, at];
    onChange(
      element.value.slice(0, next.from) +
        next.insert +
        element.value.slice(caret),
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      enabled &&
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      continueInList(event);
      return;
    }
    if (
      enabled &&
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === 'e'
    ) {
      event.preventDefault();
      markAsCode();
    }
  }

  /** The marked layer behind the field scrolls with it. */
  function syncScroll(top: number) {
    if (mirror.current) mirror.current.scrollTop = top;
  }

  return { field, mirror, markAsCode, markAsList, onKeyDown, syncScroll };
}

/** The shortcut for marking code, as the keyboard names it. */
const codeShortcut =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
    ? '⌘E'
    : 'Ctrl+E';

/**
 * A field of the form: its label (with „Oznacz jako kod” on the right where code can be
 * marked), a hint that stays visible above it (not in the field, where it would go away while
 * typing), the field sized for what is expected, and what it lacks said under it.
 */
function FlowTextField({
  label,
  hint,
  value,
  onChange,
  placeholder,
  rows,
  required,
  error,
  codeFormatting,
  onEnter,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  error?: string;
  codeFormatting?: boolean;
  /** What Enter does in a one-line field (instead of sending the whole step). */
  onEnter?: (field: HTMLInputElement) => void;
}) {
  const id = useId();
  const { field, mirror, markAsCode, markAsList, onKeyDown, syncScroll } =
    useCodeMarking(value, onChange, !!codeFormatting);
  const described =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') ||
    undefined;
  const textarea = (
    <textarea
      ref={field}
      id={id}
      rows={rows}
      required={required}
      maxLength={maxTaskDescriptionLength}
      placeholder={placeholder}
      aria-invalid={error ? true : undefined}
      aria-describedby={described}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      onScroll={(event) => syncScroll(event.currentTarget.scrollTop)}
    />
  );
  return (
    <div className="wizard-content-field" data-invalid={error ? '' : undefined}>
      <div className="wizard-content-label">
        <label htmlFor={id}>{label}</label>
      </div>
      {hint && (
        <p className="wizard-content-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {rows && codeFormatting ? (
        <div className="wizard-content-code">
          {/*
            The field's own bar, as in any editor's text box: marking code (with its shortcut
            beside it) and lists belong to the field.
          */}
          <div className="wizard-code-toolbar">
            <button
              type="button"
              className="wizard-code-button"
              title={`Oznacz zaznaczenie jako kod (${codeShortcut})`}
              aria-keyshortcuts="Control+E"
              // Keep the selection in the field while the button is pressed.
              onMouseDown={(event) => event.preventDefault()}
              onClick={markAsCode}
            >
              <Icon name="code" /> Oznacz jako kod
              <kbd className="wizard-code-shortcut" aria-hidden="true">
                {codeShortcut}
              </kbd>
            </button>
            <button
              type="button"
              className="wizard-code-button"
              title="Zamień zaznaczone wiersze na punkty (albo zacznij wiersz od „- ”)"
              onMouseDown={(event) => event.preventDefault()}
              onClick={markAsList}
            >
              <Icon name="list" /> Lista punktów
            </button>
          </div>
          <div className="create-code-field">
            {/* The same text behind the field, with code marked. */}
            <div className="create-code-mirror" ref={mirror} aria-hidden="true">
              {markedCode(value)}
            </div>
            {textarea}
          </div>
        </div>
      ) : rows ? (
        textarea
      ) : (
        <input
          id={id}
          required={required}
          maxLength={200}
          enterKeyHint={onEnter && 'next'}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (!onEnter || event.key !== 'Enter') return;
            if (event.nativeEvent.isComposing) return;
            event.preventDefault();
            onEnter(event.currentTarget);
          }}
        />
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

/** A section of the form: a heading (and how needed it is), a hint, then its parts. */
function FlowSection({
  id,
  title,
  optional,
  beside,
  hint,
  children,
}: {
  id: string;
  title: string;
  /** Nothing in it has to be written; „zalecane” where it is worth it all the same. */
  optional?: 'opcjonalnie' | 'zalecane';
  /** On the title's line, quieter (the method's signature). */
  beside?: ReactNode;
  hint: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="wizard-content-section" aria-labelledby={id}>
      <div className="wizard-content-heading">
        <h3 id={id}>{title}</h3>
        {beside}
        {optional && <span className="wizard-optional">{optional}</span>}
      </div>
      <p className="wizard-content-hint">{hint}</p>
      {children}
    </section>
  );
}

/**
 * „Metoda” in the form: the signature from the code as one line of code (not a field),
 * then a field per parameter and one for the result. Each field starts with the very piece of
 * the signature it is about, coloured as there („parametr String text”, „wynik int”), in one
 * grey part of the field: what is described is right at the description. The grey parts are as
 * wide as the widest, so every description starts in the same place.
 */
function FlowMethod({
  methodName,
  returnType,
  output,
  outputPlaceholder,
  notes,
  notesPlaceholder,
  parameters,
  codeHint,
  wholeClass,
  onOutput,
  onNotes,
  onParameters,
}: MethodProps) {
  // Free text about the parameters is only kept for tasks that already have it (older tasks
  // described them that way); new ones use the list.
  const [showNotes] = useState(() => notes.trim() !== '');
  const fromCode = methodName.trim() !== '';
  const hint = codeHint.charAt(0).toUpperCase() + codeHint.slice(1);
  function describe(id: number, description: string) {
    onParameters(
      parameters.map((parameter) =>
        parameter.id === id ? { ...parameter, description } : parameter,
      ),
    );
  }
  if (wholeClass)
    return (
      <FlowSection
        id="create-method-title"
        title="Metoda"
        beside={
          <code className="wizard-signature">
            <code className="method-signature">
              <span className="method-signature-keyword">class</span>{' '}
              <span className="method-signature-name">
                {wholeClass.split('.').at(-1)!}
              </span>
            </code>
          </code>
        }
        hint="Testy wywołują po kolei metody całej klasy. Napisz w treści zadania, co ma robić każda z nich."
      />
    );
  return (
    <FlowSection
      id="create-method-title"
      title="Metoda"
      beside={
        <code
          className="wizard-signature"
          data-pending={fromCode ? undefined : ''}
        >
          {fromCode ? (
            <MethodSignature
              returnType={returnType}
              name={methodName}
              parameters={parameters}
            />
          ) : (
            <MethodSignature
              returnType="int"
              name="nazwaMetody"
              parameters={[{ type: 'String', name: 'parametr' }]}
            />
          )}
        </code>
      }
      hint={
        fromCode
          ? 'Sygnatura pochodzi z kodu. Możesz dopisać, co znaczą parametry i co zwraca metoda.'
          : `${hint}.`
      }
    >
      <div className="wizard-params">
        <ListMotion
          ids={parameters.map(({ id }) => id)}
          enter={unfoldKeyframes}
        >
          {parameters.map((parameter, index) => {
            const number = index + 1;
            const known = parameter.name.trim() && parameter.type.trim();
            return (
              <label
                className="wizard-param"
                key={parameter.id}
                data-motion-id={parameter.id}
              >
                <span className="wizard-param-term" aria-hidden="true">
                  <span className="wizard-param-kind">parametr</span>
                  {known ? (
                    <code>
                      <TypeText type={parameter.type} /> {parameter.name}
                    </code>
                  ) : (
                    <code>{number}.</code>
                  )}
                </span>
                <textarea
                  aria-label={
                    'Opis parametru ' + (parameter.name.trim() || number)
                  }
                  rows={1}
                  maxLength={maxTaskDescriptionLength}
                  placeholder="Co oznacza i jakie ma wartości"
                  value={parameter.description}
                  onChange={(event) =>
                    describe(parameter.id, event.target.value)
                  }
                />
              </label>
            );
          })}
        </ListMotion>
        <label className="wizard-param">
          <span className="wizard-param-term" aria-hidden="true">
            <span className="wizard-param-kind">wynik</span>
            {returnType.trim() && (
              <code>
                <TypeText type={returnType} />
              </code>
            )}
          </span>
          <textarea
            aria-label="Opis wyniku metody"
            rows={1}
            maxLength={maxTaskDescriptionLength}
            placeholder={outputPlaceholder}
            value={output}
            onChange={(event) => onOutput(event.target.value)}
          />
        </label>
      </div>
      {showNotes && (
        <textarea
          className="wizard-param-notes"
          aria-label="Uwagi o parametrach"
          rows={1}
          maxLength={maxTaskDescriptionLength}
          placeholder={notesPlaceholder}
          value={notes}
          onChange={(event) => onNotes(event.target.value)}
        />
      )}
    </FlowSection>
  );
}

/**
 * A field for a Java value (an example's input or result) coloured like the
 * editor: the coloured text lies under the field, whose own text is see-through,
 * so typing, selecting and the caret work as in any field. Where the field
 * cannot grow with its text (no field-sizing), it stays a plain field.
 */
function CodeValueField({
  value,
  children,
}: {
  value: string;
  children: ReactNode;
}) {
  return (
    <span className="create-code-value">
      <span className="create-code-value-colors" aria-hidden="true">
        <JavaValue text={value} />
        {/* A last empty line still takes its height, as in the field. */}
        {value.endsWith('\n') && ' '}
      </span>
      {children}
    </span>
  );
}

/** Values of Java: no capitals, corrections or red underlines from the phone's keyboard. */
const codeInput = {
  spellCheck: false,
  autoCapitalize: 'none',
  autoCorrect: 'off',
} as const;

const exampleErrorId = 'create-example-error';
/** The field of an example that lacks its value. */
const lacking = {
  'aria-invalid': true,
  'aria-describedby': exampleErrorId,
} as const;

/** „Dodaj …” at the end of a list and, beside it, what was just removed with „Cofnij”. */
function AddItem({
  button,
  onAdd,
  removed,
  onUndo,
  children,
}: {
  button: RefObject<HTMLButtonElement | null>;
  onAdd: () => void;
  removed?: string;
  onUndo: () => void;
  children: ReactNode;
}) {
  return (
    <div className="wizard-add-row">
      <button ref={button} type="button" className="wizard-add" onClick={onAdd}>
        <Icon name="plus" /> {children}
      </button>
      {/* Always there: a screen reader says only what changes in a place it knows. */}
      <span className="wizard-references-removed" role="status">
        {removed && (
          <>
            {removed}{' '}
            <button type="button" className="wizard-undo" onClick={onUndo}>
              Cofnij
            </button>
          </>
        )}
      </span>
    </div>
  );
}

export function TaskDescriptionFields({
  title,
  description,
  overview,
  sections,
  onTitle,
  onOverview,
  onSections,
  codeHint,
  wholeClass,
  editRequired = false,
  files = [],
  errors,
  onPreview,
  minutes,
  onEditFiles,
}: Props) {
  const viewName = useId();
  // The view on the switch, and the view shown: it changes once the other one has left.
  const [selected, setSelected] = useState<View>('edit');
  const [view, setView] = useState<View>('edit');
  const shownView = useRef<HTMLDivElement>(null);
  const fieldsView = useRef<HTMLDivElement>(null);
  const previewView = useRef<HTMLDivElement>(null);
  const leaving = useRef<Leaving | null>(null);
  const entering = useRef<Entering | null>(null);
  if (editRequired && (view !== 'edit' || selected !== 'edit')) {
    // An error in this section: show what to fix.
    setSelected('edit');
    setView('edit');
  }
  // Also while they were already leaving: they come back whole.
  useLayoutEffect(() => {
    if (editRequired) stopLeaving();
  }, [editRequired]);

  // At every change of a text, and when the page gets another width.
  useLayoutEffect(() => {
    if (!fieldsGrow) growFields(fieldsView.current);
  });
  useEffect(() => {
    if (fieldsGrow) return;
    const again = () => growFields(fieldsView.current);
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, []);

  // The view that comes in glides in from the side of its part of the switch; the
  // section and everything under it settle to its height.
  useLayoutEffect(() => {
    const entry = entering.current;
    const container = shownView.current;
    const incoming = (view === 'edit' ? fieldsView : previewView).current;
    const outgoing = (view === 'edit' ? previewView : fieldsView).current;
    if (!entry || !container || !incoming || !outgoing) return;
    entering.current = null;
    for (const animation of entry.animations) animation.cancel();
    stopFrames(container);
    if (entry.tops) {
      entry.tops.delete(incoming);
      entry.tops.delete(outgoing);
      playFlow(container, entry.tops, undefined, entry.frames);
    }
    incoming.animate(
      [
        { opacity: 0, transform: `translateX(${-entry.side * 0.75}rem)` },
        { opacity: 1, transform: 'none' },
      ],
      enterTiming,
    );
  }, [view]);

  function stopLeaving() {
    const current = leaving.current;
    if (!current) return;
    leaving.current = null;
    window.clearTimeout(current.timer);
    for (const animation of current.animations) animation.cancel();
    if (shownView.current) stopFrames(shownView.current);
  }

  function switchView(next: View) {
    if (next === selected) return;
    if (next === 'preview') onPreview?.();
    setSelected(next);
    stopLeaving();
    // Back to the shown view before it had left.
    if (next === view) return;
    const container = shownView.current;
    const outgoing = (view === 'edit' ? fieldsView : previewView).current;
    if (!container || !outgoing || !canAnimate(container)) {
      setView(next);
      return;
    }
    // To the preview everything goes left, back to the fields right.
    const side = next === 'preview' ? -1 : 1;
    const animations = [
      outgoing.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: `translateX(${side * 0.75}rem)` },
        ],
        { ...leaveTiming, fill: 'forwards' },
      ),
    ];
    // Nothing is measured on the click: it answers at once. Where everything is, is read just
    // before the views are changed, and the panel goes to its new height with the one coming in.
    const timer = window.setTimeout(() => {
      leaving.current = null;
      entering.current = {
        animations,
        side,
        tops: measureFlow(container),
        frames: measureFrames(container),
      };
      setView(next);
    }, leaveTiming.duration);
    leaving.current = { animations, timer };
  }

  const examples = sections.examples ?? [];
  const constraints = sections.constraints ?? [];
  const parameters = sections.parameters ?? [];
  const parameterNames = parameters.map(({ name }) => name.trim());
  const exampleList = useRemovableItems<Example>(
    examples,
    (items) => onSections({ examples: items }),
    isExampleFilled,
  );
  const constraintList = useRemovableItems<Constraint>(
    constraints,
    (items) => onSections({ constraints: items }),
    ({ text }) => text.trim() !== '',
  );
  /** Where the caret goes in a constraint just split off. */
  const constraintCaret = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const caret = constraintCaret.current;
    constraintCaret.current = undefined;
    const field = document.activeElement;
    if (caret !== undefined && field instanceof HTMLTextAreaElement)
      field.setSelectionRange(caret, caret);
  }, [sections.constraints]);

  function addExample() {
    exampleList.add({ input: '', output: '', explanation: '' });
  }

  function updateExample(id: number, patch: Partial<Omit<Example, 'id'>>) {
    onSections({
      examples: examples.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    });
  }

  function addConstraint() {
    constraintList.add({ text: '' });
  }

  /** What was typed or pasted into a constraint; line breaks in it make further ones. */
  function writeConstraint(
    id: number,
    { value: written, selectionStart }: HTMLTextAreaElement,
    typed: boolean,
  ) {
    const value = written.replace(/\r/g, '');
    const at = constraints.findIndex((item) => item.id === id);
    if (!value.includes('\n')) {
      onSections({
        constraints: constraints.map((item) =>
          item.id === id ? { id, text: value } : item,
        ),
      });
      return;
    }
    // Enter in an empty one: it is the next one already.
    if (!value.trim()) return;
    const lines = splitConstraint(value, selectionStart, typed, withoutBullet);
    // Only the signs of a list pasted, with nothing after them.
    if (!lines.length) return;
    const next = constraints[at + 1];
    // Enter before one that waits empty: on to it, not another between them.
    const waiting =
      typed && lines.length > 1 && !lines.at(-1)!.text.trim() && next
        ? !next.text.trim()
        : false;
    if (waiting) lines.pop();
    let newId = constraintList.newId();
    const items = lines.map(({ text }, index) => ({
      id: index ? newId++ : id,
      text,
    }));
    const caretLine = lines.findIndex(({ caret }) => caret !== undefined);
    constraintCaret.current = waiting ? 0 : lines[caretLine]?.caret;
    constraintList.focusOn(
      waiting ? next!.id : (items[caretLine] ?? items.at(-1)!).id,
    );
    onSections({
      constraints: [
        ...constraints.slice(0, at),
        ...items,
        ...constraints.slice(at + 1),
      ],
    });
  }

  const fields = (
    <div className="wizard-content" hidden={view !== 'edit'} ref={fieldsView}>
      <FlowTextField
        label="Tytuł"
        required
        placeholder="np. Policz małe samogłoski"
        value={title}
        onChange={onTitle}
        error={errors?.title}
        // On to the text, not to the next step over everything written here.
        onEnter={(field) =>
          field
            .closest('.wizard-content')
            ?.querySelector<HTMLElement>('textarea')
            ?.focus()
        }
      />
      <FlowTextField
        label="Opis"
        hint="Zacznij od zdania, co uczestnik ma zrobić. Niżej w punktach zasady i nietypowe przypadki z testów."
        rows={5}
        required
        value={overview}
        onChange={onOverview}
        error={errors?.overview}
        codeFormatting
      />
      <FlowMethod
        methodName={sections.methodName ?? ''}
        returnType={sections.returnType ?? ''}
        output={sections.output ?? ''}
        outputPlaceholder="Co zwraca, także gdy nic nie pasuje"
        notes={sections.input ?? ''}
        notesPlaceholder={taskDescriptionFields[0].placeholder}
        parameters={parameters}
        codeHint={codeHint}
        wholeClass={wholeClass}
        onOutput={(output) => onSections({ output })}
        onNotes={(value) => onSections({ input: value })}
        onParameters={(next) => onSections({ parameters: next })}
      />
      <FlowSection
        id="create-examples-title"
        title="Przykłady"
        optional="zalecane"
        hint="Wystarczą jeden lub dwa: zwykły i nietypowy, np. dla pustego tekstu."
      >
        <div className="wizard-examples" ref={exampleList.list}>
          <ListMotion
            ids={examples.map(({ id }) => id)}
            enter={unfoldKeyframes}
          >
            {examples.map((example, index) => {
              const number = exampleList.numberOf(example, index);
              const gap =
                errors?.example?.id === example.id ? errors.example : undefined;
              const inputs = parameterNames.length
                ? splitExampleInput(example.input, parameterNames)
                : [example.input];
              return (
                <div
                  key={example.id}
                  className="wizard-example"
                  role="group"
                  aria-label={'Przykład ' + number}
                  tabIndex={-1}
                  data-motion-id={example.id}
                  ref={exampleList.itemRef(example.id)}
                >
                  <div className="wizard-example-head">
                    <span className="wizard-example-title">
                      Przykład {number}
                    </span>
                    <button
                      type="button"
                      className="wizard-remove"
                      aria-label={'Usuń przykład ' + number}
                      onClick={() => exampleList.remove(example, index)}
                    >
                      <Icon name="close" />
                    </button>
                  </div>
                  <div className="wizard-example-values">
                    {inputs.map((value, at) => {
                      const name = parameterNames.length
                        ? parameterNames[at] || 'parametr ' + (at + 1)
                        : '';
                      return (
                        <label
                          className="wizard-prefixed"
                          data-invalid={gap?.at === at ? '' : undefined}
                          key={at}
                        >
                          <span
                            className="wizard-param-term"
                            aria-hidden="true"
                          >
                            {name ? (
                              <code>{name}</code>
                            ) : (
                              <span className="wizard-param-kind">wejście</span>
                            )}
                          </span>
                          <CodeValueField value={value}>
                            <textarea
                              className="create-field-code"
                              aria-label={
                                'Wejście przykładu ' +
                                number +
                                (name ? ': ' + name : '')
                              }
                              {...codeInput}
                              {...(gap?.at === at && lacking)}
                              rows={1}
                              maxLength={maxTaskDescriptionLength}
                              placeholder={
                                at === 0 ? 'np. "codelobby"' : 'Wartość'
                              }
                              value={value}
                              onChange={(event) => {
                                if (!parameterNames.length) {
                                  updateExample(example.id, {
                                    input: event.target.value,
                                  });
                                  return;
                                }
                                const values = [...inputs];
                                values[at] = event.target.value;
                                updateExample(example.id, {
                                  input: joinExampleInput(
                                    values,
                                    parameterNames,
                                  ),
                                });
                              }}
                            />
                          </CodeValueField>
                        </label>
                      );
                    })}
                    <label
                      className="wizard-prefixed"
                      data-invalid={gap?.at === 'output' ? '' : undefined}
                    >
                      <span className="wizard-param-term" aria-hidden="true">
                        <span className="wizard-param-kind">wynik</span>
                      </span>
                      <CodeValueField value={example.output}>
                        <textarea
                          className="create-field-code"
                          aria-label={'Wynik przykładu ' + number}
                          {...codeInput}
                          {...(gap?.at === 'output' && lacking)}
                          rows={1}
                          maxLength={maxTaskDescriptionLength}
                          placeholder="np. 3"
                          value={example.output}
                          onChange={(event) =>
                            updateExample(example.id, {
                              output: event.target.value,
                            })
                          }
                        />
                      </CodeValueField>
                    </label>
                  </div>
                  {gap && (
                    <p className="field-error" id={exampleErrorId}>
                      {gap.message}
                    </p>
                  )}
                  <label className="wizard-prefixed">
                    <span className="wizard-param-term" aria-hidden="true">
                      <span className="wizard-param-kind">wyjaśnienie</span>
                    </span>
                    <textarea
                      aria-label={'Wyjaśnienie przykładu ' + number}
                      rows={1}
                      maxLength={maxTaskDescriptionLength}
                      placeholder="Dlaczego taki wynik"
                      value={example.explanation}
                      onChange={(event) =>
                        updateExample(example.id, {
                          explanation: event.target.value,
                        })
                      }
                    />
                  </label>
                </div>
              );
            })}
          </ListMotion>
          {/*
            In the list, after the examples: the same gap above it as between examples, so
            adding and removing moves everything below by exactly as much as it should.
          */}
          <AddItem
            button={exampleList.addButton}
            onAdd={addExample}
            removed={
              exampleList.removed &&
              `Usunięto przykład ${exampleList.removed.number}.`
            }
            onUndo={exampleList.bringBack}
          >
            Dodaj przykład
          </AddItem>
        </div>
      </FlowSection>
      <FlowSection
        id="create-constraints-title"
        title="Ograniczenia"
        optional="opcjonalnie"
        hint="Co metoda może założyć o danych: zakres liczb, długość tekstu, czy mogą być puste."
      >
        <div className="wizard-constraints" ref={constraintList.list}>
          <ListMotion ids={constraints.map(({ id }) => id)}>
            {constraints.map((constraint, index) => {
              const { id, text } = constraint;
              const number = constraintList.numberOf(constraint, index);
              return (
                <div
                  className="wizard-constraint wizard-prefixed"
                  key={id}
                  tabIndex={-1}
                  data-motion-id={id}
                  ref={constraintList.itemRef(id)}
                >
                  <span
                    className="wizard-param-term wizard-constraint-number"
                    aria-hidden="true"
                  >
                    {number}
                  </span>
                  <textarea
                    aria-label={'Ograniczenie ' + number}
                    rows={1}
                    maxLength={maxTaskDescriptionLength}
                    placeholder="np. 1 ≤ długość tekstu ≤ 1000"
                    value={text}
                    onKeyDown={(event) => {
                      // Backspace in an empty one: back to the one before, as in any list.
                      if (event.key !== 'Backspace' || text || !index) return;
                      const before = event.currentTarget
                        .closest('.wizard-constraint')
                        ?.previousElementSibling?.querySelector('textarea');
                      if (!before) return;
                      event.preventDefault();
                      before.focus();
                      before.setSelectionRange(
                        before.value.length,
                        before.value.length,
                      );
                      constraintList.remove(constraint, index);
                    }}
                    onChange={(event) =>
                      writeConstraint(
                        id,
                        event.target,
                        !/^insertFrom/.test(
                          (event.nativeEvent as InputEvent).inputType ?? '',
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="wizard-remove"
                    aria-label={'Usuń ograniczenie ' + number}
                    onClick={() => constraintList.remove(constraint, index)}
                  >
                    <Icon name="close" />
                  </button>
                </div>
              );
            })}
          </ListMotion>
          <AddItem
            button={constraintList.addButton}
            onAdd={addConstraint}
            removed={
              constraintList.removed &&
              `Usunięto ograniczenie ${constraintList.removed.number}.`
            }
            onUndo={constraintList.bringBack}
          >
            Dodaj ograniczenie
          </AddItem>
        </div>
      </FlowSection>
    </div>
  );

  return (
    <div
      className="create-description create-description--flow"
      ref={shownView}
    >
      <div className="wizard-content-switch">
        <SegmentedChoice
          name={viewName}
          legend="Widok treści zadania"
          legendHidden
          options={viewOptions}
          value={selected}
          onChange={switchView}
        />
      </div>
      {fields}
      <div hidden={view !== 'preview'} ref={previewView}>
        <ParticipantPreview
          title={title}
          description={description}
          files={files}
          visible={view === 'preview'}
          minutes={minutes}
          onEditFiles={onEditFiles}
        />
      </div>
    </div>
  );
}
