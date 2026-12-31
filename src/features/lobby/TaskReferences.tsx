import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { focusInView } from '../../app/scrollToSection';
import { Button } from '../../shared/components/Button';
import { useFinger } from '../../shared/usePhone';
import { Icon } from '../../shared/components/Icon';
import { JavaEditorWhenHere as JavaEditor } from '../workspace/JavaEditorWhenHere';
import { WorkspaceFiles } from '../workspace/WorkspaceFiles';
import { whenSettled } from '../workspace/whenIdle';
import { fileRoleTags, javaSourceClass } from './javaFileImport';
import { maxJavaFileBytes } from './javaTaskConfig';
import { FileTabs } from './FileTabs';
import { canAnimate, unfoldKeyframes } from './flowMotion';
import { ListMotion } from './ListMotion';
import {
  editableFiles,
  isReferenceFilled,
  maxReferences,
  referenceContent,
  type ReferenceDraft,
} from './referenceDrafts';
import { flowClose, flowOpen, revealDistance } from './revealCard';
import type { ProjectFile } from './TaskProjectEditor';
import { useDisclosureMotion } from './useDisclosureMotion';
import { useFileDrop } from './useFileDrop';
import { useFileTabs } from './useFileTabs';
import { useItemMotion } from './useItemMotion';

/** Colors of the references from the site's palette, from the top: neighbours clearly differ. */
/** Full colours from the surfer.ai palette: pink, violet, green, then pink and violet again. */
const referenceTones = [
  'reference-pink',
  'reference-violet',
  'reference-green',
  'reference-pink',
  'reference-violet',
] as const;

function referenceTone(index: number) {
  return referenceTones[index % referenceTones.length];
}

/** A removed reference and the place it stood in. */
type Removed = { draft: ReferenceDraft; index: number };

/** Keeps exactly one anchor after a reference is removed. */
function withAnchor(drafts: ReferenceDraft[]) {
  if (!drafts.length || drafts.some(({ anchor }) => anchor)) return drafts;
  return drafts.map((draft, index) => ({ ...draft, anchor: index === 0 }));
}

/**
 * The speed-ranking references of the task: numbered, each with a label, one of them the anchor
 * (100%), each in its own pastel color. Opening one shows the editable files to write it in, by
 * hand or by dropping .java files; it unfolds the way list items appear.
 */
export function TaskReferences({
  files,
  drafts,
  onDrafts,
  disabled,
  layout = 'cards',
  fixed = false,
  heading,
  onEditFiles,
  error,
  errorId,
}: {
  files: ProjectFile[];
  drafts: ReferenceDraft[];
  onDrafts: Dispatch<SetStateAction<ReferenceDraft[]>>;
  disabled: boolean;
  /**
   * The references are the task's own places (a lobby's session): their code is written here,
   * but none is added, removed or renamed, and the anchor stays where the task has it.
   */
  fixed?: boolean;
  /**
   * The flow layout's title and line, in place of the task form's; null: none (what is around
   * says what these are), the section named for readers only.
   */
  heading?: { title: string; hint: ReactNode } | null;
  /**
   * cards: the task form; flow: the lobby wizard's step, a section like the others there, and an
   * opened reference written in the same window as the files step's (the participant's editor:
   * the project, the open files as tabs, the code; .java files dropped anywhere on it).
   */
  layout?: 'cards' | 'flow';
  /** The wizard: the way to the files step, for when there is no file to write a reference in. */
  onEditFiles?: () => void;
  /** The wizard, after „Dalej”: what is wrong with the references, shown under them. */
  error?: string;
  errorId?: string;
}) {
  const flow = layout === 'flow';
  const titleId = useId();
  const editable = useMemo(() => editableFiles(files), [files]);
  const { listRef, openKey, closingKey, toggle, open, openAdded } =
    useDisclosureMotion(
      // An opened reference is seen whole: the page goes up as it unfolds.
      flow
        ? { move: flowOpen, fold: flowClose, reveal: revealDistance }
        : { reveal: revealDistance },
    );
  // Which files are open is one for all the references: opening another shows the same file.
  const tabs = useFileTabs(editable);
  const { selectedFile, select } = tabs;
  // Ids handed out from here on are never ids of references the page started with, so a
  // removed default is not taken for a newly added one either.
  const nextId = useRef(Math.max(-1, ...drafts.map(({ id }) => id)) + 1);
  // The reference removed last, while it can still be brought back. It is offered only once the
  // row is really gone (its folding is over): brought back sooner, the list would count both.
  const [removed, setRemoved] = useState<Removed>();
  const leaving = useRef(new Map<number, Removed>());
  // The rows being removed (folding still).
  const removing = useRef(new Set<number>());
  const [going, setGoing] = useState<ReadonlySet<number>>(() => new Set());
  const motion = useItemMotion(
    drafts,
    (items) => {
      onDrafts(withAnchor(items));
      for (const id of removing.current) {
        if (items.some((item) => item.id === id)) continue;
        removing.current.delete(id);
        const gone = leaving.current.get(id);
        leaving.current.delete(id);
        if (gone) setRemoved(gone);
      }
      setGoing(new Set(removing.current));
    },
    flow ? flowClose : undefined,
  );
  // The list as it will be: the rows that stay take their new numbers, colours and „Punkt
  // odniesienia” as the removed one starts to go, not in a jump once it is gone.
  const staying = withAnchor(drafts.filter(({ id }) => !going.has(id)));
  // Where the focus goes once the list has changed: to a returned row, or, after a removal that
  // left it nowhere (the pressed × is gone), to the row now in that place or to „Dodaj wzorzec”.
  const focusNext = useRef<
    { id: number } | { row: number; scroll: number } | undefined
  >(undefined);
  const addButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const want = focusNext.current;
    if (!want) return;
    const list = listRef.current;
    if ('id' in want) {
      const row = list?.querySelector<HTMLElement>(
        `:scope > [data-motion-id="${want.id}"] .create-reference-toggle`,
      );
      if (!row) return;
      focusNext.current = undefined;
      row.focus();
      return;
    }
    // Still folding: its row is there, and so is the button that was pressed.
    if (removing.current.size) return;
    focusNext.current = undefined;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    const rows = list?.querySelectorAll<HTMLElement>(
      ':scope > [data-motion-id] .create-reference-toggle',
    );
    const next =
      rows?.[Math.min(want.row, rows.length - 1)] ?? addButton.current;
    // Whoever has scrolled on while the row folded is not brought back.
    if (Math.abs(window.scrollY - want.scroll) > 4)
      next?.focus({ preventScroll: true });
    else focusInView(next ?? null);
  }, [drafts, listRef]);
  // „Punkt odniesienia” is a choice only among several: one reference is it anyway. A lobby's
  // own places always say which one it is (there it is the one that has to be written).
  const several = staying.length > 1;
  // The wizard: what is in each reference, its code editor with it, kept ready while it is folded.
  // Made out of sight, one per free moment, after the step opens; from then on it stays in its
  // place, laid out and only not drawn (create-wizard.css), so opening and folding it make nothing
  // and take nothing apart. One opened before its editor is ready gets it once its unfolding is
  // over (made then, it would hold the motion's frames).
  const [kept, setKept] = useState<ReadonlySet<number>>(() => new Set());
  const keep = useCallback(
    (id: number) =>
      setKept((current) =>
        current.has(id) ? current : new Set(current).add(id),
      ),
    [],
  );
  const placed = useRef({
    holders: new Map<number, HTMLElement>(),
    slots: new Map<number, HTMLElement>(),
  });
  const placeEditor = useCallback((id: number) => {
    const { holders, slots } = placed.current;
    const holder = holders.get(id);
    const place = slots.get(id);
    if (holder && place && holder.parentElement !== place) place.append(holder);
  }, []);
  const registerHolder = useCallback(
    (id: number, holder: HTMLElement | null) => {
      const { holders } = placed.current;
      if (holder) {
        holders.set(id, holder);
        placeEditor(id);
      } else {
        holders.get(id)?.remove();
        holders.delete(id);
      }
    },
    [placeEditor],
  );
  const registerSlot = useCallback(
    (id: number, slot: HTMLElement | null) => {
      const { slots } = placed.current;
      if (slot) slots.set(id, slot);
      else slots.delete(id);
      placeEditor(id);
    },
    [placeEditor],
  );
  const draftIds = drafts.map(({ id }) => id).join(',');
  useEffect(() => {
    if (
      !flow ||
      !editable.length ||
      typeof window.matchMedia !== 'function' ||
      /jsdom/i.test(navigator.userAgent)
    )
      return;
    // (No reference yet: nothing to make. An empty text would read as the id 0.)
    const next = draftIds
      .split(',')
      .filter(Boolean)
      .map(Number)
      .find((id) => !kept.has(id));
    if (next === undefined) return;
    // Not during the step's entrance or a reference's opening or folding (their frames would
    // wait): each of them puts the next one off; then one per free moment.
    return whenSettled(() => keep(next), kept.size ? 0 : 400, 2000);
  }, [flow, editable.length, draftIds, kept, keep, openKey, closingKey]);
  useEffect(() => {
    if (!flow || openKey === undefined || kept.has(openKey)) return;
    let lastScroll = 0;
    let timer: number | undefined;
    const scrolled = () => {
      lastScroll = performance.now();
    };
    const whenStill = () => {
      if (performance.now() - lastScroll < 80)
        timer = window.setTimeout(whenStill, 40);
      else keep(openKey);
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    timer = window.setTimeout(whenStill, 410);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', scrolled);
    };
  }, [flow, openKey, kept, keep]);
  // A reference just made the anchor: its „Punkt odniesienia · 100%” on the row pops in, as
  // „Zapisano” does in the profile.
  const popAnchor = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const key = popAnchor.current;
    popAnchor.current = undefined;
    if (key === undefined) return;
    const badge = listRef.current?.querySelector<HTMLElement>(
      `:scope > [data-motion-id="${key}"] .create-reference-anchor`,
    );
    if (!badge || !canAnimate(badge)) return;
    badge.animate(
      [
        { transform: 'scale(0.6)', opacity: 0 },
        { transform: 'scale(1.1)', opacity: 1, offset: 0.55 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 440, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
    );
  }, [drafts, going, listRef]);

  function update(key: number, patch: Partial<ReferenceDraft>) {
    onDrafts((current) =>
      current.map((draft) =>
        draft.id === key ? { ...draft, ...patch } : draft,
      ),
    );
  }

  function setFile(key: number, fileKey: number, content: string) {
    onDrafts((current) =>
      current.map((draft) =>
        draft.id === key
          ? { ...draft, files: { ...draft.files, [fileKey]: content } }
          : draft,
      ),
    );
  }

  /** A reference opens on a file, also after every tab was closed in the one before. */
  function showFile() {
    if (!selectedFile) select(editable[0]?.key);
  }

  function setAnchor(key: number) {
    popAnchor.current = key;
    onDrafts((current) =>
      current.map((draft) => ({ ...draft, anchor: draft.id === key })),
    );
  }

  /** An id never used here before (see add). */
  function newId() {
    const id = Math.max(nextId.current, ...drafts.map((draft) => draft.id + 1));
    nextId.current = id + 1;
    return id;
  }

  /** Removing: what would be a loss (a name, code) is kept, to be brought back with „Cofnij”. */
  function remove(draft: ReferenceDraft, index: number) {
    setRemoved(undefined);
    if (draft.label.trim() || isReferenceFilled(draft, files))
      leaving.current.set(draft.id, { draft, index });
    removing.current.add(draft.id);
    setGoing(new Set(removing.current));
    // The anchor goes: the one that is it now says so with the same small pop as when chosen.
    const left = drafts.filter(({ id }) => !removing.current.has(id));
    if (left.length > 1 && !left.some(({ anchor }) => anchor))
      popAnchor.current = left[0]!.id;
    focusNext.current = { row: index, scroll: window.scrollY };
    motion.remove(draft.id);
  }

  function bringBack() {
    if (!removed) return;
    const { draft, index } = removed;
    setRemoved(undefined);
    const id = newId();
    onDrafts((current) => {
      if (current.length >= maxReferences) return current;
      const next = [...current];
      next.splice(Math.min(index, next.length), 0, { ...draft, id });
      // It was the anchor: it is again. Otherwise the anchor stays where it is (and when
      // none is left, there is one again).
      return draft.anchor
        ? next.map((item) => ({ ...item, anchor: item.id === id }))
        : withAnchor(next);
    });
    // The returned row takes the focus: „Cofnij” is gone, and its name says what came back.
    focusNext.current = { id };
  }

  function add() {
    // Never the id of a removed reference: what is kept per id (which one is open, its
    // motion) would take the new one for the old and it would not unfold.
    const id = newId();
    setRemoved(undefined);
    // The first one is the anchor (100%): there is always one while there are any.
    onDrafts((current) => [
      ...current,
      {
        id,
        label: '',
        anchor: !current.some(({ anchor }) => anchor),
        files: {},
      },
    ]);
    if (!flow) {
      openAdded(id);
      return;
    }
    // The wizard: the new row comes in on its own (short), then opens as a click on it does,
    // the page following it. One tall card coming in at once read as a strange unfolding.
    showFile();
    // Whoever has scrolled on meanwhile is not brought back to it.
    const at = window.scrollY;
    window.setTimeout(() => open(id, Math.abs(window.scrollY - at) > 4), 300);
  }

  return (
    <section
      className={
        flow
          ? 'create-references wizard-content-section wizard-references'
          : 'create-references'
      }
      data-tone="blue"
      data-empty={!drafts.length || undefined}
      aria-labelledby={heading === null ? undefined : titleId}
      aria-label={heading === null ? 'Wzorce do rankingu szybkości' : undefined}
    >
      {heading === null ? null : flow ? (
        <>
          <div className="wizard-content-heading">
            <h3 id={titleId}>
              {heading?.title ?? 'Wzorce do rankingu szybkości'}
            </h3>
            {!heading && <span className="wizard-optional">opcjonalnie</span>}
          </div>
          <p className="wizard-content-hint">
            {heading ? (
              heading.hint
            ) : (
              // One line, as the other optional parts of the wizard have; with no file to write
              // in, that line is the way to add one.
              <>
                {editable.length ? (
                  <>
                    Twoje rozwiązania zadania: po sesji porównamy z nimi czasy
                    uczestników. Bez wzorca ranking pominie to zadanie;
                    dopiszesz go też później, w lobby.
                  </>
                ) : (
                  <>
                    Aby napisać wzorzec, dodaj plik do edycji w{' '}
                    {onEditFiles ? (
                      <button
                        type="button"
                        className="wizard-undo"
                        onClick={onEditFiles}
                      >
                        „Plikach projektu”
                      </button>
                    ) : (
                      '„Plikach projektu”'
                    )}
                    .
                  </>
                )}
              </>
            )}
          </p>
        </>
      ) : (
        <div className="create-references-heading">
          <h3 id={titleId}>Wzorce do rankingu szybkości</h3>
          <p className="lobby-hint">
            Twoje rozwiązania zadania, np. od słabego do dobrego. Punkt
            odniesienia wyznacza 100%, pozostałe pokażą się w rankingu obok
            uczestników. Puste wzorce nie są zapisywane.
          </p>
        </div>
      )}
      {!editable.length ? (
        // The wizard's own line above already says it.
        flow && heading === undefined ? null : (
          <p className="lobby-hint">
            Dodaj plik do edycji w „Plikach projektu”, aby napisać wzorce.
          </p>
        )
      ) : (
        <div
          className="create-reference-list"
          // No list for readers while there is nothing in it.
          role={drafts.length ? 'list' : undefined}
          ref={listRef}
        >
          {/* A new reference unfolds from its bar down, like a new table row. */}
          <ListMotion ids={drafts.map(({ id }) => id)} enter={unfoldKeyframes}>
            {drafts.map((saved, index) => {
              const place = staying.findIndex(({ id }) => id === saved.id);
              // The one that goes keeps what it says until it is gone.
              const leaves = place < 0;
              const draft = leaves ? saved : staying[place]!;
              const number = (leaves ? index : place) + 1;
              const marked =
                fixed || (leaves ? drafts.length > 1 : staying.length > 1);
              const open = openKey === draft.id;
              const shown = open || closingKey === draft.id;
              // Folded, but ready (see kept).
              const folded = !shown && kept.has(draft.id);
              const filled = isReferenceFilled(draft, files);
              const bodyId = `${titleId}-reference-${draft.id}`;
              return (
                <div
                  className="create-reference"
                  role="listitem"
                  key={draft.id}
                  data-motion-id={draft.id}
                  data-tone={referenceTone(number - 1)}
                  data-open={open || undefined}
                  ref={motion.itemRef(draft.id)}
                >
                  <div className="create-reference-row">
                    <button
                      type="button"
                      className="create-reference-toggle"
                      aria-label={[
                        `Wzorzec ${number}${draft.label.trim() ? ` · ${draft.label.trim()}` : ''}`,
                        draft.anchor && marked && 'punkt odniesienia',
                        filled ? 'uzupełniony' : 'pusty',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                      aria-expanded={open}
                      aria-controls={bodyId}
                      disabled={disabled}
                      onClick={() => {
                        if (!open) showFile();
                        toggle(draft.id);
                      }}
                    >
                      <span
                        className="create-example-number"
                        aria-hidden="true"
                      >
                        {number}
                      </span>
                      <span className="create-reference-title">
                        {/* Only its name: the section says what it is, the circle which one. */}
                        {draft.label.trim() || (
                          <span className="create-reference-unnamed">
                            Bez nazwy
                          </span>
                        )}
                      </span>
                      {/* One reference is the anchor anyway: said only once there is a choice. */}
                      {draft.anchor && marked && (
                        <span className="create-reference-anchor">
                          <span>Punkt odniesienia · </span>100%
                        </span>
                      )}
                      <span
                        className="create-reference-state"
                        data-filled={filled || undefined}
                      >
                        {/* Filled: a green tick. Empty: the word alone (a pencil read as „edit”). */}
                        {flow && filled && <Icon name="check" />}
                        <span>{filled ? 'Uzupełniony' : 'Pusty'}</span>
                      </span>
                      <Icon
                        name="chevron"
                        className="create-reference-chevron"
                      />
                    </button>
                    {!fixed && (
                      <Button
                        variant="secondary"
                        className="create-quiet-button"
                        aria-label={`Usuń wzorzec ${number}`}
                        disabled={disabled}
                        onClick={() => remove(draft, index)}
                      >
                        <Icon name="close" />
                      </Button>
                    )}
                  </div>
                  {(shown || folded) && (
                    <ReferenceBody
                      folded={folded}
                      flow={flow}
                      fixed={fixed}
                      registerSlot={registerSlot}
                      id={bodyId}
                      number={number}
                      draft={draft}
                      files={editable}
                      tabs={tabs}
                      onChange={(patch) => update(draft.id, patch)}
                      onContent={(fileKey, content) =>
                        setFile(draft.id, fileKey, content)
                      }
                      onAnchor={() => setAnchor(draft.id)}
                      several={several}
                    />
                  )}
                </div>
              );
            })}
          </ListMotion>
        </div>
      )}
      {flow && error && (
        <p
          className="wizard-check-error"
          role="alert"
          id={errorId}
          tabIndex={-1}
        >
          <Icon name="alert" />
          <span>{error}</span>
        </p>
      )}
      {flow &&
        drafts
          .filter(({ id }) => kept.has(id))
          .map((draft) => (
            <KeptReferenceEditor
              key={draft.id}
              draft={draft}
              files={editable}
              file={selectedFile}
              onContent={setFile}
              register={registerHolder}
            />
          ))}
      {flow && !!editable.length && !fixed && (
        <div className="wizard-references-add">
          <button
            ref={addButton}
            type="button"
            className="wizard-add"
            disabled={disabled || drafts.length >= maxReferences}
            onClick={add}
          >
            <Icon name="plus" /> Dodaj wzorzec
          </button>
          {/* A removed reference with a name or code can be brought back. */}
          <span className="wizard-references-removed" role="status">
            {removed && (
              <>
                Usunięto wzorzec
                {removed.draft.label.trim() &&
                  ` „${removed.draft.label.trim()}”`}
                .{' '}
                <button
                  type="button"
                  className="wizard-undo"
                  onClick={bringBack}
                >
                  Cofnij
                </button>
              </>
            )}
          </span>
          {/* Always there, shown and hidden softly (not popping in and out with the count). */}
          <span
            className="wizard-references-limit"
            data-shown={staying.length >= maxReferences || undefined}
            aria-hidden={staying.length < maxReferences}
          >
            Najwyżej {maxReferences} wzorce.
          </span>
        </div>
      )}
      {!flow && !!editable.length && (
        <Button
          variant="secondary"
          className="create-tinted-button create-reference-add"
          disabled={disabled || drafts.length >= maxReferences}
          onClick={add}
        >
          <Icon name="plus" />
          {drafts.length >= maxReferences
            ? `Najwyżej ${maxReferences} ${maxReferences < 5 ? 'wzorce' : 'wzorców'}`
            : 'Dodaj wzorzec'}
        </Button>
      )}
    </section>
  );
}

const pathOf = (file: ProjectFile) => file.path || 'Nowy plik';

/** Folded, it waits as it was: writing in another reference does not draw it again. */
const ReferenceBody = memo(
  ReferenceBodyView,
  (before, next) => before.folded && next.folded,
);

/**
 * A reference's code editor, kept: in an element of its own (a portal) that is put in its place in
 * the reference. One editor for all its files, so another file shows at once and each keeps its
 * caret.
 */
function KeptReferenceEditor({
  draft,
  files,
  file,
  onContent,
  register,
}: {
  draft: ReferenceDraft;
  files: ProjectFile[];
  /** The file shown; none with every tab closed. */
  file?: ProjectFile;
  onContent: (id: number, fileKey: number, content: string) => void;
  register: (id: number, holder: HTMLElement | null) => void;
}) {
  const { id } = draft;
  const [holder] = useState(() => {
    const element = document.createElement('div');
    element.style.display = 'contents';
    return element;
  });
  useLayoutEffect(() => {
    register(id, holder);
    return () => register(id, null);
  }, [id, holder, register]);
  const sources = useMemo(
    () =>
      files.map((source) => ({
        path: pathOf(source),
        role: 'EDITABLE' as const,
        content: referenceContent(draft, source),
      })),
    [files, draft],
  );
  return createPortal(
    <JavaEditor
      file={file && { path: pathOf(file), role: 'EDITABLE' }}
      files={sources}
      onChange={(path, code) => {
        const written = files.find((source) => pathOf(source) === path);
        if (written) onContent(id, written.key, code);
      }}
      follow
      offline
    />,
    holder,
  );
}

function ReferenceBodyView({
  folded,
  flow,
  fixed,
  registerSlot,
  id,
  number,
  draft,
  files,
  tabs,
  onChange,
  onContent,
  onAnchor,
  several,
}: {
  /** Out of sight, kept ready (TaskReferences). */
  folded: boolean;
  /** There is more than one reference: the anchor can be chosen. */
  several: boolean;
  flow: boolean;
  /** The task's own places: no renaming, the anchor stays (TaskReferences). */
  fixed: boolean;
  /** The wizard: this reference's kept code editor is put in its place here, once it is ready. */
  registerSlot: (id: number, slot: HTMLElement | null) => void;
  id: string;
  number: number;
  draft: ReferenceDraft;
  /** The files the reference is written in (the editable ones). */
  files: ProjectFile[];
  tabs: ReturnType<typeof useFileTabs<ProjectFile>>;
  onChange: (patch: Partial<ReferenceDraft>) => void;
  onContent: (fileKey: number, content: string) => void;
  onAnchor: () => void;
}) {
  const file = tabs.selectedFile;
  const chooser = useRef<HTMLInputElement>(null);
  const finger = useFinger();
  const tree = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('');
  // Each restore turns the button's arrow once, instead of a message.
  const [restored, setRestored] = useState(0);
  // Where the kept editor is put (a stable ref: put once, not again on every render).
  const draftId = draft.id;
  const slotRef = useCallback(
    (slot: HTMLDivElement | null) => registerSlot(draftId, slot),
    [registerSlot, draftId],
  );
  const panelId = id + '-code';
  const tabId = (key: number) => `${id}-tab-${key}`;

  function closeTab(key: number) {
    const shown = tabs.close(key);
    (shown === undefined
      ? tree.current?.querySelector<HTMLElement>('[data-file-id]')
      : document.getElementById(tabId(shown))
    )?.focus();
  }

  /** Each .java file replaces the editable file of the same name (or the open one). */
  async function read(selected: File[]) {
    const own = { ...draft.files };
    const loaded: ProjectFile[] = [];
    const skipped: string[] = [];
    const only = file ?? (files.length === 1 ? files[0] : undefined);
    for (const upload of selected) {
      let content: string | undefined;
      if (
        upload.name.toLowerCase().endsWith('.java') &&
        upload.size <= maxJavaFileBytes
      )
        content = await upload
          .arrayBuffer()
          .then((bytes) =>
            new TextDecoder('utf-8', { fatal: true }).decode(bytes),
          )
          .catch(() => undefined);
      // Two packages may each have a Node.java: the code says which of them it is.
      const named = files.filter(
        ({ path }) => path.split('/').at(-1) === upload.name,
      );
      const target =
        content === undefined
          ? undefined
          : named.length > 1
            ? (named.find(
                (item) =>
                  javaSourceClass(item.path, item.content) ===
                  javaSourceClass(upload.name, content),
              ) ?? named.find(({ key }) => key === file?.key))
            : (named[0] ?? (selected.length === 1 ? only : undefined));
      if (!target || content === undefined) {
        skipped.push(upload.name);
        continue;
      }
      own[target.key] = content;
      loaded.push(target);
    }
    const shortName = ({ path }: ProjectFile) => {
      const name = path.split('/').at(-1)!;
      return files.filter((item) => item.path.split('/').at(-1) === name)
        .length > 1
        ? path
        : name;
    };
    onChange({ files: own });
    // What was read is what shows.
    if (loaded.length && !loaded.some(({ key }) => key === file?.key))
      tabs.select(loaded[0].key);
    setStatus(
      [
        loaded.length && `Wczytano: ${loaded.map(shortName).join(', ')}.`,
        skipped.length &&
          `Pominięto: ${skipped.join(', ')} (potrzebny plik .java do 256 KiB o nazwie pliku do edycji).`,
      ]
        .filter(Boolean)
        .join(' '),
    );
  }

  function restore() {
    onChange({ files: {} });
    setStatus('');
    setRestored((count) => count + 1);
  }

  /** The button stands with the open file: only that one gets its starter code back. */
  function restoreFile() {
    if (!file) return;
    onChange({
      files: Object.fromEntries(
        Object.entries(draft.files).filter(([key]) => Number(key) !== file.key),
      ),
    });
    setStatus('');
    setRestored((count) => count + 1);
  }

  const { over: dropping, place: dropPlace } = useFileDrop(
    (selected) => void read(selected),
  );
  const fileInput = (
    <input
      ref={chooser}
      type="file"
      accept=".java"
      multiple
      hidden
      aria-label={`Pliki wzorca ${number}`}
      onChange={(event) => {
        void read([...(event.currentTarget.files ?? [])]);
        event.currentTarget.value = '';
      }}
    />
  );
  const restoreIcon = (
    <Icon
      key={restored}
      name="rerun"
      className={restored ? 'create-reference-turn' : undefined}
    />
  );
  // What was read and what was skipped, apart: the first green at the end of the row, the
  // second under it.
  const [loadedWords, skippedWords] = status.includes('Pominięto:')
    ? [
        status.slice(0, status.indexOf('Pominięto:')).trim(),
        status.slice(status.indexOf('Pominięto:')),
      ]
    : [status, ''];

  if (flow)
    return (
      <div
        className="create-reference-body create-project--flow wizard-reference-body"
        id={id}
        data-disclosure-body
        data-folded={folded || undefined}
        inert={folded}
      >
        {!fixed && (
          <div className="wizard-reference-settings">
            <label className="wizard-reference-name">
              <span>Nazwa w rankingu</span>
              <input
                maxLength={40}
                placeholder="np. Wolny"
                aria-label={`Nazwa wzorca ${number}`}
                value={draft.label}
                onChange={(event) => onChange({ label: event.target.value })}
                // Enter ends the name, not the step.
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing)
                    event.preventDefault();
                }}
              />
            </label>
            {several && (
              <>
                {/* Its words say which it is; chosen, there is nothing left to press. */}
                <button
                  type="button"
                  className="wizard-anchor"
                  data-chosen={draft.anchor || undefined}
                  aria-disabled={draft.anchor || undefined}
                  onClick={draft.anchor ? undefined : onAnchor}
                >
                  <span className="wizard-anchor-dot" aria-hidden="true" />
                  {draft.anchor
                    ? 'Punkt odniesienia · 100%'
                    : 'Ustaw jako punkt odniesienia'}
                </button>
                {/* What the term means, where it is chosen (the results say the same). */}
                <p className="wizard-anchor-note">
                  Punkt odniesienia to 100% w rankingu: im więcej procent, tym
                  szybciej.
                </p>
              </>
            )}
          </div>
        )}
        {/* As over the project: files from the computer in one quiet line, and what was read. */}
        <div className="wizard-import">
          <p>
            Napisz rozwiązanie poniżej. Pliki .java{' '}
            {finger ? 'możesz też' : 'przeciągnij na okno albo'}{' '}
            <span className="wizard-import-choose">
              <button
                type="button"
                className="wizard-undo"
                onClick={() => chooser.current?.click()}
              >
                {finger ? 'wczytać' : 'wybierz z dysku'}
              </button>
              :
            </span>{' '}
            zastąpią kod plików o tych samych nazwach.
          </p>
          {loadedWords && (
            <p className="wizard-import-status" role="status">
              <Icon name="checkCircle" /> {loadedWords}
            </p>
          )}
          {fileInput}
        </div>
        {skippedWords && (
          <p className="wizard-tree-notice" role="status">
            {skippedWords}
          </p>
        )}
        <div
          className="wizard-ide"
          data-disclosure-solid
          role="group"
          aria-label={`Pliki wzorca ${number}`}
          data-dragging={dropping || undefined}
          ref={dropPlace}
        >
          {dropping && (
            <div className="wizard-project-drop" aria-hidden="true">
              <span className="wizard-file-drop-icon">
                <Icon name="file" />
              </span>
              <p>Upuść pliki tutaj</p>
              <small>Plik zastąpi kod pliku o tej samej nazwie.</small>
            </div>
          )}
          <div ref={tree} className="wizard-ide-tree">
            <WorkspaceFiles
              className="workspace-source-tree"
              files={files.map((source) => ({
                id: source.key,
                path: pathOf(source),
                role: 'EDITABLE' as const,
              }))}
              selected={tabs.selectedKey}
              open={tabs.select}
              roleTags={fileRoleTags}
              tips={false}
            />
          </div>
          <div className="workspace-source">
            <div className="workspace-tabs-bar">
              <FileTabs
                files={tabs.openFiles}
                selected={tabs.selectedKey}
                tabId={tabId}
                panelId={panelId}
                onSelect={tabs.select}
                onClose={closeTab}
              />
              <div className="workspace-code-side">
                <button
                  type="button"
                  className="wizard-ide-restore"
                  aria-label="Przywróć kod startowy"
                  disabled={!file || draft.files[file.key] === undefined}
                  onClick={restoreFile}
                >
                  {restoreIcon}
                  <span>Przywróć kod startowy</span>
                  {/* In a narrow row: the file's name keeps its room. */}
                  <span>Przywróć</span>
                </button>
              </div>
            </div>
            {!file && (
              <p className="workspace-no-file">
                Wybierz plik w drzewie projektu.
              </p>
            )}
            {/* The kept editor goes here; until it is ready, the place is as dark as the code. */}
            <div
              role="tabpanel"
              id={panelId}
              aria-labelledby={file && tabId(file.key)}
              hidden={!file}
            >
              <div ref={slotRef} className="wizard-reference-slot" />
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <div className="create-reference-body" id={id} data-disclosure-body>
      <div className="create-reference-settings">
        <label className="create-reference-name">
          <input
            maxLength={40}
            placeholder="np. Słaby"
            aria-label={`Nazwa wzorca ${number}`}
            value={draft.label}
            onChange={(event) => onChange({ label: event.target.value })}
          />
        </label>
        <Button
          variant="secondary"
          className="create-code-button create-reference-anchor-button"
          disabled={draft.anchor}
          onClick={onAnchor}
        >
          <Icon name="checkCircle" />
          {draft.anchor
            ? 'To jest punkt odniesienia'
            : 'Ustaw jako punkt odniesienia'}
        </Button>
        <Button
          variant="secondary"
          className="create-code-button create-reference-restore"
          disabled={!Object.keys(draft.files).length}
          onClick={restore}
        >
          {restoreIcon} Przywróć kod startowy
        </Button>
      </div>
      <div
        className="create-reference-drop"
        data-dragging={dropping || undefined}
        ref={dropPlace}
      >
        <Icon name="file" />
        <span>
          {dropping
            ? 'Upuść pliki tutaj'
            : 'Przeciągnij pliki .java albo pisz w edytorze poniżej.'}
        </span>
        {fileInput}
        <Button
          variant="secondary"
          className="create-code-button"
          onClick={() => chooser.current?.click()}
        >
          Wybierz pliki
        </Button>
      </div>
      {status && (
        <p className="lobby-hint" role="status">
          {status}
        </p>
      )}
      {file && (
        <div className="create-editor create-reference-editor">
          <div className="create-tree-column">
            <WorkspaceFiles
              className="create-source-tree"
              files={files.map((source) => ({
                id: source.key,
                path: pathOf(source),
                role: 'EDITABLE' as const,
              }))}
              selected={file.key}
              open={tabs.select}
            />
          </div>
          <div className="create-source">
            <div className="workspace-path">
              <span title={file.path}>
                {(file.path || 'Nowy plik').split('/').join(' / ')}
              </span>
              <span>Java</span>
            </div>
            <JavaEditor
              key={`${draft.id}-${file.key}`}
              file={{ path: file.path || 'Nowy plik', role: 'EDITABLE' }}
              content={referenceContent(draft, file)}
              onChange={(_, content) => onContent(file.key, content)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
