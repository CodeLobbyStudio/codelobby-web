import { useEffect, useState } from 'react';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import {
  referenceLabel,
  type ReferenceSolutions,
  type SpeedRanking,
} from './lobbyApi';
import { maxJavaFileBytes, maxJavaProjectBytes } from './javaTaskConfig';
import {
  editableFiles,
  isReferenceFilled,
  referenceContent,
  type ReferenceDraft,
} from './referenceDrafts';
import { TaskReferences } from './TaskReferences';
import type { ProjectFile } from './TaskProjectEditor';
import '../workspace/workspace.css';
import './create-lobby.css';
import './create-fresh.css';
import './create-wizard.css';

/** The task's project as the task form has it: each file with a key, its role and code. */
function projectFiles(task: SpeedRanking): ProjectFile[] {
  const project =
    task.editor?.project ??
    task.editableFiles.map((path) => ({
      path,
      role: 'EDITABLE' as const,
      content: '',
    }));
  return project.map(({ path, role, content }, key) => ({
    key,
    path,
    type: role,
    content,
  }));
}

/** The task's references (its places: the anchor and the others) as drafts with their code. */
function slotDrafts(
  task: SpeedRanking,
  files: ProjectFile[],
): ReferenceDraft[] {
  return task.slots.map(({ key, label, anchor }, index) => {
    const own: Record<number, string> = {};
    for (const { path, content } of task.editor?.savedReferences[key] ?? []) {
      const file = files.find((item) => item.path === path);
      if (file) own[file.key] = content;
    }
    return {
      id: index,
      // Its own name (the row numbers it already), or the old levels' words.
      label: label?.trim() || referenceLabel(task, key),
      anchor,
      files: own,
    };
  });
}

/**
 * What is written here and not saved yet, by lobby and task: the room may be left for a moment (a
 * link, the browser's back) and come back to. In this page's memory only.
 */
const unsaved = new Map<string, ReferenceDraft[]>();

/**
 * References for a task that came without them (made before references existed, say): the
 * lobby keeps its own copy of the task, so they are written here, for this session only. The
 * same references as in the task form (numbered rows that open into the files and the code,
 * .java files dropped in), in the task's own places; saved once the tests pass.
 */
export default function SessionReferences({
  lobbyId,
  task,
  prepare,
  busy,
  problem,
  onUnsaved,
}: {
  lobbyId: number;
  task: SpeedRanking;
  /** Why these references were not taken, said by the button that sent them. */
  problem?: string;
  /** Something is written here that the start of the session would lose. */
  onUnsaved: (taskId: number, waits: boolean) => void;
  prepare: (
    task: SpeedRanking,
    solutions: ReferenceSolutions,
  ) => Promise<boolean>;
  busy: boolean;
}) {
  const [files] = useState(() => projectFiles(task));
  const place = `${lobbyId} ${task.taskVersionId}`;
  const [drafts, setDrafts] = useState(
    () => unsaved.get(place) ?? slotDrafts(task, files),
  );
  const [error, setError] = useState('');
  const anchor = drafts.find((draft) => draft.anchor);
  const ready = !!anchor && isReferenceFilled(anchor, files);
  const written = drafts.some((draft) => isReferenceFilled(draft, files));
  useEffect(() => {
    if (written) unsaved.set(place, drafts);
    else unsaved.delete(place);
  }, [drafts, place, written]);
  const { taskId } = task;
  useEffect(() => {
    if (!written) return;
    onUnsaved(taskId, true);
    // Closing or reloading the tab would lose it: the browser asks first.
    const beforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      onUnsaved(taskId, false);
      window.removeEventListener('beforeunload', beforeUnload);
    };
  }, [onUnsaved, taskId, written]);

  async function save() {
    if (busy || !ready) return;
    const editable = editableFiles(files);
    const encoder = new TextEncoder();
    const solutions: ReferenceSolutions = {};
    for (const draft of drafts) {
      if (!isReferenceFilled(draft, files)) continue;
      const sources = editable.map((file) => ({
        path: file.path,
        content: referenceContent(draft, file),
      }));
      const sizes = sources.map(
        ({ content }) => encoder.encode(content).byteLength,
      );
      if (
        sizes.some((size) => size > maxJavaFileBytes) ||
        sizes.reduce((total, size) => total + size, 0) > maxJavaProjectBytes
      ) {
        setError(
          `Wzorzec „${draft.label}” przekracza limit 256 KiB na plik lub 2 MiB na projekt.`,
        );
        return;
      }
      solutions[task.slots[draft.id].key] = sources;
    }
    setError('');
    if (await prepare(task, solutions)) unsaved.delete(place);
  }

  const told = error || problem;

  return (
    <div className="lobby-create create-fresh create-wizard session-references">
      <TaskReferences
        layout="flow"
        fixed
        files={files}
        drafts={drafts}
        onDrafts={setDrafts}
        disabled={busy}
        heading={null}
      />
      {told && <Alert title={told} variant="error" announce />}
      <div className="session-references-save">
        <p>
          {ready
            ? 'Przed zapisaniem sprawdzimy, czy wzorce przechodzą testy zadania.'
            : `Uzupełnij „${anchor?.label ?? 'punkt odniesienia'}”, który jest punktem odniesienia.`}
        </p>
        <Button
          className="lobby-primary"
          onClick={() => void save()}
          loading={busy}
          disabled={!ready}
          loadingLabel="Sprawdzanie wzorców…"
        >
          <Icon name="checkCircle" /> Zapisz wzorce
        </Button>
      </div>
    </div>
  );
}
