import { isNumberedReference, type TaskReference } from './lobbyApi';
import type { ProjectFile } from './TaskProjectEditor';

/** The most references a task can have (say: a slow one, a medium one as the anchor, a fast one). */
export const maxReferences = 3;

/**
 * A reference while the author edits it: its own text for each editable file, keyed by the
 * project file's key so renaming a file keeps what was written. A file without its own text
 * still has the starter code.
 */
export type ReferenceDraft = {
  id: number;
  label: string;
  anchor: boolean;
  files: Record<number, string>;
};

/**
 * None at first: references are optional, and what is optional in the wizard is added on request
 * („Dodaj wzorzec”, as examples and limits are in the description step). Three empty rows to fill
 * in made an optional part look like work still to be done.
 */
export function defaultReferenceDrafts(): ReferenceDraft[] {
  return [];
}

/** The saved references of a task as drafts; none when it has none. */
export function referenceDrafts(
  references: TaskReference[],
  files: ProjectFile[],
): ReferenceDraft[] {
  if (!references.length) return defaultReferenceDrafts();
  return references.map((reference, index) => {
    const own: Record<number, string> = {};
    for (const { path, content } of reference.files) {
      const file = files.find((item) => item.path === path);
      // Saved with every file; one it did not change follows the starter code, now as before.
      if (file && content !== file.content) own[file.key] = content;
    }
    return {
      id: index,
      // Saved without a name it was numbered („Wzorzec 2”): no name here either, so the next
      // save numbers it anew (after another one was removed, say).
      label: isNumberedReference(reference.label) ? '' : reference.label,
      anchor: reference.anchor,
      files: own,
    };
  });
}

export function editableFiles(files: ProjectFile[]) {
  return files.filter(({ type }) => type === 'EDITABLE');
}

/** The text of one file in a reference: its own, or the starter code. */
export function referenceContent(draft: ReferenceDraft, file: ProjectFile) {
  return draft.files[file.key] ?? file.content;
}

/** A reference counts once it differs from the starter code somewhere. */
export function isReferenceFilled(draft: ReferenceDraft, files: ProjectFile[]) {
  return editableFiles(files).some((file) => {
    const content = referenceContent(draft, file);
    return content.trim() !== '' && content !== file.content;
  });
}

/**
 * What is saved with the task: the filled references in order, each with every editable
 * file. Empty ones are left out; the anchor has to be one of the filled ones.
 */
export function referencesForSave(
  drafts: ReferenceDraft[],
  files: ProjectFile[],
): { references: TaskReference[] } | { error: string } {
  const filled = drafts.filter((draft) => isReferenceFilled(draft, files));
  if (!filled.length) return { references: [] };
  const anchorIndex = drafts.findIndex(({ anchor }) => anchor);
  const anchor = drafts[anchorIndex];
  if (!anchor || !filled.includes(anchor)) {
    const name = anchor
      ? `Wzorzec ${anchorIndex + 1}${anchor.label.trim() ? ` · ${anchor.label.trim()}` : ''}`
      : 'punkt odniesienia';
    return {
      error: `Uzupełnij „${name}”, który jest punktem odniesienia, albo oznacz tak inny wzorzec.`,
    };
  }
  const editable = editableFiles(files);
  return {
    references: filled.map((draft) => ({
      // Numbered among the saved ones: empty rows are left out, so they do not count.
      label: draft.label.trim() || `Wzorzec ${filled.indexOf(draft) + 1}`,
      anchor: draft.anchor,
      files: editable.map((file) => ({
        path: file.path.trim(),
        content: referenceContent(draft, file),
      })),
    })),
  };
}
