import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { Icon } from '../../shared/components/Icon';
import {
  loadTaskWorkspace,
  onTaskWorkspace,
  taskWorkspaceModule,
} from '../workspace/taskWorkspaceAhead';
import { whenSettled } from '../workspace/whenIdle';
import { noPublicTests } from '../workspace/workspaceNotes';
import type { TaskFile } from './lobbyApi';
import './participant-preview.css';

type Props = {
  title: string;
  description: string;
  files: readonly TaskFile[];
  /** The preview is on screen: only then does it follow the form. */
  visible: boolean;
  /** How long the session lasts, for the clock; without it (a task of its own) there is none. */
  minutes?: number;
  /** Where the code is written: an attempt to type in it says so, with a way there. */
  onEditFiles?: () => void;
};

/** How long the note stays when the pointer is not on it. */
const noteTime = 4000;

const notes = {
  code: 'To tylko podgląd. Kod zmienisz w kroku „Pliki projektu”.',
  button: 'To tylko podgląd. Ten przycisk zadziała u uczestnika w lobby.',
};

/** What would leave, run or hand in: in the preview it only says what it is. */
const pageButtons =
  '.workspace-back-pill, .workspace-submit, .workspace-run-button';

/**
 * A key that would change the code: a character, a line break, a deletion, or pasting and
 * cutting. Moving the caret, selecting, copying and searching stay as they are.
 */
function isEdit(event: KeyboardEvent) {
  if (event.altKey) return false;
  if (event.ctrlKey || event.metaKey)
    return ['v', 'x'].includes(event.key.toLowerCase());
  return (
    event.key.length === 1 ||
    ['Enter', 'Backspace', 'Delete', 'Process'].includes(event.key)
  );
}

/** The editor's own text input, not the search field or another widget inside it. */
function inCode(target: EventTarget) {
  return (
    target instanceof Element &&
    target.matches('.native-edit-context, textarea.inputarea')
  );
}

const nothing = () => {};
const here = () => taskWorkspaceModule !== undefined;
const exit = { to: '/lobbies', label: 'Wyjdź do lobby', confirm: true };
const submission = { pending: false, error: '', confirm: nothing };

/**
 * The task as its participant will see it: not a drawing of their editor but the editor's own page
 * (TaskWorkspace), with this task in it, so the two cannot come to differ. Its panels fold, its
 * files open and its texts scroll as they will there; the code is only to read, and the buttons
 * that leave, run and hand in say that this is a preview.
 */
export const ParticipantPreview = memo(
  function ParticipantPreview({
    title,
    description,
    files,
    visible,
    minutes,
    onEditFiles,
  }: Props) {
    const ready = useSyncExternalStore(onTaskWorkspace, here);
    const [asked, setAsked] = useState(visible);
    if (visible && !asked) setAsked(true);
    // Made in a free moment, out of sight, before anyone asks: a whole editor page takes too long
    // to make between a click and what it shows. Never while someone writes (whenSettled).
    useEffect(() => {
      if (asked || !ready || /jsdom/i.test(navigator.userAgent)) return;
      return whenSettled(() => setAsked(true), 700, 2500);
    }, [asked, ready]);
    // Fetched as the step opens, so the first look at the preview does not wait for it.
    const failed = useWorkspaceCode(ready);
    /*
     * What the server gives a participant: the file to fill in and the ones to read. No tests, not
     * even the public ones: those come only as Run's results.
     */
    const shown = useMemo(
      () =>
        files.flatMap(({ path, type, content }) =>
          path.trim() && (type === 'EDITABLE' || type === 'READ_ONLY')
            ? [{ path, role: type, content }]
            : [],
        ),
      [files],
    );
    const canRun = files.some(
      ({ path, type }) => path.trim() && type === 'VISIBLE_TEST',
    );
    const [note, setNote] = useState<{ why: keyof typeof notes; on: boolean }>({
      why: 'code',
      on: false,
    });
    const noteTimer = useRef<number | undefined>(undefined);
    useEffect(() => () => window.clearTimeout(noteTimer.current), []);

    const hideNote = () => setNote(({ why }) => ({ why, on: false }));
    function hideNoteLater() {
      window.clearTimeout(noteTimer.current);
      noteTimer.current = window.setTimeout(hideNote, noteTime);
    }
    /** Kept from the workspace, which would refuse it with no word why, or do it. */
    function answer(
      event: KeyboardEvent | ClipboardEvent | MouseEvent,
      why: keyof typeof notes,
    ) {
      event.preventDefault();
      event.stopPropagation();
      setNote({ why, on: true });
      hideNoteLater();
    }
    function onEdit(event: KeyboardEvent | ClipboardEvent) {
      if (inCode(event.target)) answer(event, 'code');
    }

    const Workspace = taskWorkspaceModule?.TaskWorkspace;
    return (
      <aside
        className="participant-preview"
        aria-label="Podgląd uczestnika"
        data-untitled={title.trim() ? undefined : ''}
        onClickCapture={(event) => {
          if ((event.target as Element).closest(pageButtons))
            answer(event, 'button');
        }}
        onKeyDownCapture={(event) => {
          if (event.key === 'Escape') hideNote();
          else if ((event.ctrlKey || event.metaKey) && event.key === 'Enter')
            answer(event, 'button');
          else if (isEdit(event)) onEdit(event);
        }}
        onPasteCapture={onEdit}
        onCutCapture={onEdit}
      >
        {asked && Workspace ? (
          <Workspace
            preview
            title={title.trim() || 'Tytuł zadania'}
            description={description}
            files={shown}
            onEdit={nothing}
            exit={exit}
            submission={submission}
            seconds={minutes ? minutes * 60 : undefined}
            draftMessage={shown.length ? 'Kod zapisany' : undefined}
            draftTone="saved"
            onRun={canRun ? nothing : undefined}
            notice={!canRun && shown.length > 0 && <p>{noPublicTests}</p>}
            results={null}
          />
        ) : (
          <p className="participant-preview-waiting" role="status">
            {failed
              ? 'Nie udało się wczytać podglądu. Ponawiam próbę…'
              : 'Wczytywanie podglądu…'}
          </p>
        )}
        <div className="participant-preview-foot">
          <div
            className="participant-preview-note"
            data-shown={note.on}
            aria-hidden={!note.on}
            inert={!note.on}
            onPointerEnter={() => window.clearTimeout(noteTimer.current)}
            onPointerLeave={() => note.on && hideNoteLater()}
          >
            <span>{notes[note.why]}</span>
            {note.why === 'code' && onEditFiles && (
              <button
                type="button"
                className="wizard-undo"
                onClick={onEditFiles}
              >
                Przejdź do plików
              </button>
            )}
            <button
              type="button"
              className="participant-preview-note-close"
              aria-label="Zamknij"
              title="Zamknij"
              onClick={() => {
                window.clearTimeout(noteTimer.current);
                hideNote();
              }}
            >
              <Icon name="close" />
            </button>
          </div>
          <span className="sr-only" role="status">
            {note.on ? notes[note.why] : ''}
          </span>
        </div>
      </aside>
    );
  },
  // Out of sight it waits: typing in the form does not draw a whole editor page behind it.
  (before, next) => !before.visible && !next.visible,
);

/** Asks for the workspace's code, again and again if it does not come; tells that it failed. */
function useWorkspaceCode(ready: boolean) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (ready) return;
    let wait = 2000;
    let timer = 0;
    let gone = false;
    const ask = () => {
      window.clearTimeout(timer);
      loadTaskWorkspace().catch(() => {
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
  return failed;
}
